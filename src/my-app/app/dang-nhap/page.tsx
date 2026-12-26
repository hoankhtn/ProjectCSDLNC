import { redirect } from "next/navigation";
import { HOME, getSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";
export default async function Page() {
  const s = await getSession();
  if (s) redirect(HOME[s.role]);
  return <LoginForm />;
}
