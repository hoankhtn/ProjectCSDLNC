import PortalShell from "@/components/PortalShell";
import { requirePage } from "@/lib/auth";

export default async function ReceptionLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePage("LeTan");
  return (
    <PortalShell portal="reception" user={{ hoTen: session.ten, tenDangNhap: session.tdn }}>{children}</PortalShell>
  );
}
