import { errorResponse } from "@/lib/server/errors";
import { completeOrder } from "@/lib/server/orders";
import { jsonBody, orderIdFrom } from "@/lib/server/route-utils";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const id = await orderIdFrom(ctx.params);
    const body = await jsonBody(req);
    const invoice = await completeOrder(id, {
      hinhThuc: typeof body.hinhThuc === "string" ? body.hinhThuc : undefined,
      giamGiaPhanTram: Number(body.giamGiaPhanTram) || 0,
    });
    return Response.json(invoice, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
