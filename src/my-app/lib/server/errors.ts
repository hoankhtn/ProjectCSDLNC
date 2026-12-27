import { AppError } from "@/lib/errors";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Dùng trong route handler: trả JSON {message} thay vì để Next trả trang lỗi HTML */
export function errorResponse(e: unknown) {
  if (e instanceof AppError) {
    const status = e.kind === "auth" ? 401
      : e.kind === "forbidden" ? 403
        : e.kind === "notfound" ? 404
          : e.kind === "overbooking" ? 409
            : e.kind === "server" ? 500
              : 400;
    return Response.json({ error: e.message, message: e.message, kind: e.kind, code: e.code }, { status });
  }
  if (e instanceof HttpError) return Response.json({ error: e.message, message: e.message }, { status: e.status });
  console.error(e);
  const msg = e instanceof Error ? e.message.split("\n").pop() ?? "" : "";
  return Response.json({ message: "Lỗi máy chủ: " + msg.slice(0, 200) }, { status: 500 });
}
