import { errorResponse } from "@/lib/server/errors";
import { rejectOrder } from "@/lib/server/orders";
import { jsonBody, orderIdFrom } from "@/lib/server/route-utils";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const id = await orderIdFrom(ctx.params);
    const body = await jsonBody(req);
    return Response.json(await rejectOrder(id, body.lyDo));
  } catch (e) {
    return errorResponse(e);
  }
}
