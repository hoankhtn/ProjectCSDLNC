import StaffShell from "@/components/Shell";
import { requirePage } from "@/lib/auth";
import { repo } from "@/lib/repo";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requirePage("PT");
  let tenCN: string | null = null;
  if (s.cn) {
    const cns = await repo.chiNhanh();
    tenCN = cns.find((c) => c.maCN === s.cn)?.tenCN ?? null;
  }
  return <StaffShell portal="pt" user={{ hoTen: s.ten, tenDangNhap: s.tdn, vaiTro: "PT", tenCN }}>{children}</StaffShell>;
}
