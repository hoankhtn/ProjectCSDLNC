import { NextResponse } from "next/server";
import { validateBranch } from "../../../src/utils/validateBranch";
import { branchApiError } from "../../../src/server/apiError";
import {
  createBranch,
  isBranchInput,
  listBranches,
} from "../../../src/server/branchRepository";

export async function GET() {
  try {
    return NextResponse.json(await listBranches(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return branchApiError(error, "tải danh sách");
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Dữ liệu gửi lên không phải JSON hợp lệ." }, { status: 400 });
  }

  if (!isBranchInput(body)) {
    return NextResponse.json({ message: "Thông tin chi nhánh không đúng định dạng." }, { status: 400 });
  }

  try {
    const errors = validateBranch(body, await listBranches());
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { message: "Vui lòng kiểm tra lại thông tin chi nhánh.", fieldErrors: errors },
        { status: 422 },
      );
    }

    return NextResponse.json(await createBranch(body), { status: 201 });
  } catch (error) {
    return branchApiError(error, "tạo");
  }
}
