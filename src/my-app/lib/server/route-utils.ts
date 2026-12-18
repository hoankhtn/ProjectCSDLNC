import { HttpError } from "./errors";

/** Đọc `id` trên đường dẫn /api/orders/[id]/... */
export async function orderIdFrom(params: Promise<{ id: string }>) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) throw new HttpError(400, "Mã đơn không hợp lệ.");
  return Number(id);
}

export async function jsonBody(request: Request): Promise<Record<string, unknown>> {
  const b = await request.json().catch(() => ({}));
  return b && typeof b === "object" ? (b as Record<string, unknown>) : {};
}
