import { NextResponse } from "next/server";
import { AppError } from "../../lib/errors";
import { BranchRepositoryError } from "./branchRepository";

export function branchApiError(error: unknown, operation: string) {
  if (error instanceof AppError) {
    const status = error.kind === "auth" ? 401 : error.kind === "forbidden" ? 403 : 400;
    return NextResponse.json({ error: error.message, message: error.message, kind: error.kind }, { status });
  }
  if (error instanceof BranchRepositoryError) {
    return NextResponse.json({ message: error.message }, { status: error.status });
  }

  console.error(`[api/branches] ${operation} failed`, error);
  return NextResponse.json(
    { message: `Không thể ${operation} chi nhánh. Hãy kiểm tra kết nối database và thử lại.` },
    { status: 500 },
  );
}
