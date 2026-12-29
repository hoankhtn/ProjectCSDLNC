import StaffShell from "@/components/Shell";
import { requirePage } from "@/lib/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requirePage("BanGiamDoc");
  return (
    <StaffShell portal="congty" user={{ hoTen: s.ten, tenDangNhap: s.tdn, vaiTro: s.role }}>
      {children}
    </StaffShell>
  );
}
