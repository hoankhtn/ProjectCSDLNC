import { NextResponse } from "next/server";
import { BranchRepositoryError } from "./branchRepository";

export function branchApiError(error: unknown, operation: string) {
  if (error instanceof BranchRepositoryError) {
    return NextResponse.json({ message: error.message }, { status: error.status });
  }

  console.error(`[api/branches] ${operation} failed`, error);
  return NextResponse.json(
    { message: `Không thể ${operation} chi nhánh. Hãy kiểm tra kết nối database và thử lại.` },
    { status: 500 },
  );
}
