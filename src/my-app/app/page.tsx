import { redirect } from "next/navigation";
import { HOME, getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export default async function Root() {
  const s = await getSession();
  redirect(s ? HOME[s.role] : "/dang-nhap");
}
