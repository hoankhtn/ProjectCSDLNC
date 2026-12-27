import MemberShell from "@/components/MemberShell";
import { requirePage } from "@/lib/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requirePage("HoiVien");
  return <MemberShell user={{ hoTen: s.ten, tenDangNhap: s.tdn }}>{children}</MemberShell>;
}
