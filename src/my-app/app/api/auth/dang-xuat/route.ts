import { ok, fail } from "@/lib/http";
import { audit, endSession, getSession } from "@/lib/auth";

export async function POST() {
  try {
    const s = await getSession();
    if (s) await audit(s, "DANG_XUAT", "TAI_KHOAN", s.tk);
    await endSession();
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
