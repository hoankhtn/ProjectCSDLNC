import PortalShell from "./PortalShell";

export default function MemberShell({ user, children }: { user: { hoTen: string; tenDangNhap: string }; children: React.ReactNode }) {
  return <PortalShell portal="member" user={user}>{children}</PortalShell>;
}
