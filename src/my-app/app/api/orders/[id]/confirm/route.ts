import { errorResponse } from "@/lib/server/errors";
import { confirmOrder } from "@/lib/server/orders";
import { orderIdFrom } from "@/lib/server/route-utils";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    return Response.json(await confirmOrder(await orderIdFrom(ctx.params)));
  } catch (e) {
    return errorResponse(e);
  }
}
