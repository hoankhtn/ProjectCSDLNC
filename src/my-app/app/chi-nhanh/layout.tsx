import StaffShell from "@/components/Shell";
import { BranchProvider } from "@/components/BranchContext";
import { requirePage } from "@/lib/auth";
import { repo } from "@/lib/repo";
import type { Me } from "@/lib/types";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requirePage(["BanGiamDoc", "QuanLyCN", "LeTan", "BanHang"]);
  let tenCN: string | null = null;
  if (s.cn) {
    const cns = await repo.chiNhanh();
    tenCN = cns.find((c) => c.maCN === s.cn)?.tenCN ?? null;
  }
  const user: Me = {
    maTK: s.tk, tenDangNhap: s.tdn, vaiTro: s.role, hoTen: s.ten,
    maNV: s.nv, maHV: s.hv, maCN: s.cn, tenCN,
  };
  return (
    <StaffShell portal="chinhanh" user={{ hoTen: s.ten, tenDangNhap: s.tdn, vaiTro: s.role, tenCN }}>
      <BranchProvider user={user}>{children}</BranchProvider>
    </StaffShell>
  );
}
