import { errorResponse } from "@/lib/server/errors";
import { guard } from "@/lib/auth";
import { confirmOrder } from "@/lib/server/orders";
import { orderIdFrom } from "@/lib/server/route-utils";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await guard(_req, ["QuanLy", "NVBH"]);
    return Response.json(await confirmOrder(await orderIdFrom(ctx.params)));
  } catch (e) {
    return errorResponse(e);
  }
}
