import type { NextRequest } from "next/server";
import { errorResponse } from "@/lib/server/errors";
import { guard } from "@/lib/auth";
import { lookupMember } from "@/lib/server/sales";


export async function GET(request: NextRequest) {
  try {
    await guard(request, ["QuanLy", "NVBH"]);
    const q = request.nextUrl.searchParams.get("q") ?? "";
    return Response.json(await lookupMember(q));
  } catch (e) {
    return errorResponse(e);
  }
}
