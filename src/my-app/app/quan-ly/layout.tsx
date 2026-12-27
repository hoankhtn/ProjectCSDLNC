import StaffShell from "@/components/Shell";
import { requirePage } from "@/lib/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requirePage("QuanLy");
  return <StaffShell portal="quanly" user={{ hoTen: s.ten, tenDangNhap: s.tdn, vaiTro: "QuanLy" }}>{children}</StaffShell>;
}
