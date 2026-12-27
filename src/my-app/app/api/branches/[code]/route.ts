import { NextResponse } from "next/server";
import { guard } from "../../../../lib/auth";
import { errorResponse } from "../../../../lib/server/errors";
import type { BranchStatus } from "../../../../src/types/branch";
import { validateBranch } from "../../../../src/utils/validateBranch";
import { branchApiError } from "../../../../src/server/apiError";
import {
  deleteBranch,
  isBranchInput,
  listBranches,
  setBranchStatus,
  updateBranch,
} from "../../../../src/server/branchRepository";

interface RouteContext {
  params: Promise<{ code: string }>;
}

function isStatusUpdate(value: unknown): value is { status: BranchStatus } {
  if (typeof value !== "object" || value === null || !("status" in value)) return false;
  return value.status === "active" || value.status === "paused";
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await guard(request, ["QuanLy"]);
  } catch (error) {
    return errorResponse(error);
  }
  const { code } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Dữ liệu gửi lên không phải JSON hợp lệ." }, { status: 400 });
  }

  if (isStatusUpdate(body)) {
    try {
      return NextResponse.json(await setBranchStatus(code, body.status));
    } catch (error) {
      return branchApiError(error, "cập nhật trạng thái");
    }
  }

  if (!isBranchInput(body) || body.code !== code) {
    return NextResponse.json({ message: "Thông tin chi nhánh không đúng định dạng." }, { status: 400 });
  }

  try {
    const errors = validateBranch(body, await listBranches(), code);
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { message: "Vui lòng kiểm tra lại thông tin chi nhánh.", fieldErrors: errors },
        { status: 422 },
      );
    }

    return NextResponse.json(await updateBranch(code, body));
  } catch (error) {
    return branchApiError(error, "cập nhật");
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await guard(_request, ["QuanLy"]);
  } catch (error) {
    return errorResponse(error);
  }
  const { code } = await context.params;
  try {
    await deleteBranch(code);
    return new Response(null, { status: 204 });
  } catch (error) {
    return branchApiError(error, "xóa");
  }
}
