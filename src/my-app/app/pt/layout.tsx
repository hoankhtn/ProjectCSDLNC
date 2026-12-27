import StaffShell from "@/components/Shell";
import { requirePage } from "@/lib/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requirePage("PT");
  return <StaffShell portal="pt" user={{ hoTen: s.ten, tenDangNhap: s.tdn, vaiTro: "PT" }}>{children}</StaffShell>;
}
