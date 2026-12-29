"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, useApi } from "@/lib/client";
import { Alert } from "@/components/ui";

const DEMO_ACCOUNTS = [
  ["bangiamdoc", "Cấp Công ty · Ban giám đốc"],
  ["qlcn1", "Cấp Chi nhánh · Quản lý CN Q1"],
  ["letan1", "Cấp Chi nhánh · Lễ tân Q1"],
  ["banhang1", "Cấp Chi nhánh · Bán hàng Q1"],
  ["pt101", "Huấn luyện viên (PT #101)"],
  ["hv1", "Hội viên (#1)"],
] as const;

export default function LoginForm() {
  const router = useRouter();
  const { data: sys } = useApi<{ mode: "demo" | "sqlserver" }>("/api/he-thong");
  const [ten, setTen] = useState("");
  const [mk, setMk] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await api<{ home: string }>("/api/auth/dang-nhap", { method: "POST", json: { tenDangNhap: ten, matKhau: mk } });
      router.replace(r.home);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="hidden flex-col justify-between bg-black p-12 lg:flex">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-gold-bright text-xl font-black text-ink">F</span>
          <span className="text-xl font-extrabold tracking-tight text-white">FitLife Hub</span>
        </div>
        <div>
          <h2 className="max-w-md text-4xl font-black leading-tight text-white">Hệ thống 12 chi nhánh, <span className="text-gold-bright">2 cấp quản trị rõ ràng.</span></h2>
          <p className="mt-4 max-w-md text-white/65">
            Phân quyền theo đúng chuyên biệt hóa ERD: <b>Ban giám đốc</b> (Cấp Công ty), <b>Quản lý chi nhánh / Lễ tân / Bán hàng</b> (Cấp Chi nhánh), <b>Huấn luyện viên (PT)</b> và <b>Hội viên</b>.
          </p>
        </div>
        <p className="text-xs text-white/40">© FitLife Hub · CSC12002 Cơ sở dữ liệu nâng cao</p>
      </aside>

      <main className="grid place-items-center bg-paper px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5" noValidate>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-ink">Đăng nhập</h1>
            <div className="mt-2 h-1 w-12 bg-gold-bright" />
          </div>
          <div>
            <label htmlFor="u" className="mb-1 block text-[0.8rem] font-semibold">Tên đăng nhập</label>
            <input id="u" className="field" autoComplete="username" autoFocus value={ten} onChange={(e) => setTen(e.target.value)} />
          </div>
          <div>
            <label htmlFor="p" className="mb-1 block text-[0.8rem] font-semibold">Mật khẩu</label>
            <input id="p" type="password" className="field" autoComplete="current-password" value={mk} onChange={(e) => setMk(e.target.value)} />
          </div>
          {err && <Alert kind="err">{err}</Alert>}
          <button className="btn btn-ink w-full !py-2.5" disabled={busy || !ten || !mk}>{busy ? "Đang đăng nhập…" : "Đăng nhập"}</button>

          {sys?.mode === "demo" && (
            <div className="rounded-md border border-gold bg-gold-wash p-3.5 text-xs text-gold-deep">
              <b>Chế độ demo (6 vai trò theo ERD).</b> Mật khẩu chung: <code className="font-bold">Demo@12345</code>
              <div className="mt-2 grid gap-1.5">
                {DEMO_ACCOUNTS.map(([u, l]) => (
                  <button key={u} type="button" className="flex items-center justify-between rounded border border-gold/40 bg-paper px-2.5 py-1.5 text-left hover:bg-gold-bright/20"
                    onClick={() => { setTen(u); setMk("Demo@12345"); }}>
                    <span>{l}</span>
                    <code className="font-bold text-ink">{u}</code>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
