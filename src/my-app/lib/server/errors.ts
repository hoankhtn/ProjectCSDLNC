export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Dùng trong route handler: trả JSON {message} thay vì để Next trả trang lỗi HTML */
export function errorResponse(e: unknown) {
  if (e instanceof HttpError) return Response.json({ message: e.message }, { status: e.status });
  console.error(e);
  const msg = e instanceof Error ? e.message.split("\n").pop() ?? "" : "";
  return Response.json({ message: "Lỗi máy chủ: " + msg.slice(0, 200) }, { status: 500 });
}
