"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, useApi } from "@/lib/client";
import { Alert } from "@/components/ui";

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
          <h2 className="max-w-sm text-4xl font-black leading-tight text-white">Tập luyện có kế hoạch, <span className="text-gold-bright">quản lý có kiểm soát.</span></h2>
          <p className="mt-4 max-w-sm text-white/60">Mỗi vai trò một cổng riêng: quản lý, huấn luyện viên và hội viên chỉ nhìn thấy dữ liệu của mình.</p>
        </div>
        <p className="text-xs text-white/40">© FitLife Hub</p>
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
            <div className="rounded-md border border-gold bg-gold-wash p-3 text-xs text-gold-deep">
              <b>Chế độ demo.</b> Mật khẩu chung: <code className="font-bold">Demo@12345</code>
              <div className="mt-1.5 grid gap-1">
                {[["quanly", "Quản lý"], ["pt101", "Huấn luyện viên"], ["hv1", "Hội viên"]].map(([u, l]) => (
                  <button key={u} type="button" className="text-left underline" onClick={() => { setTen(u); setMk("Demo@12345"); }}>{l}: {u}</button>
                ))}
              </div>
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
