export type ErrKind = "overbooking" | "validation" | "notfound" | "rule" | "server" | "auth" | "forbidden";

export class AppError extends Error {
  kind: ErrKind;
  code?: string;
  constructor(message: string, kind: ErrKind = "validation", code?: string) {
    super(message);
    this.kind = kind;
    this.code = code;
  }
}

type SqlErr = { number?: number; message?: string; originalError?: { info?: { number?: number } } };

/** Chuyen loi tu SQL Server (THROW 5101x, RAISERROR cua trigger, unique index) thanh AppError. */
export function fromSql(e: unknown): AppError {
  if (e instanceof AppError) return e;
  const err = e as SqlErr;
  const n = err?.number ?? err?.originalError?.info?.number;
  const msg = err?.message ?? "Loi he thong";
  switch (n) {
    case 51010:
      return new AppError("Giờ kết thúc phải sau giờ bắt đầu.", "validation", "51010");
    case 51011:
      return new AppError("PT đang được người khác đặt lịch cùng lúc, vui lòng thử lại sau vài giây.", "overbooking", "51011");
    case 51012:
      return new AppError("Hội viên không tồn tại.", "notfound", "51012");
    case 51013:
      return new AppError("Nhân viên này không phải PT đang làm việc.", "rule", "51013");
    case 51014:
      return new AppError("PT không công tác tại chi nhánh này vào ngày đã chọn.", "rule", "51014");
    case 51015:
      return new AppError("Hội viên không có gói PT còn hiệu lực hoặc đã hết buổi PT.", "rule", "51015");
    case 51016:
      return new AppError("Cảnh báo overbooking: PT đã có lịch trùng khung giờ này.", "overbooking", "51016");
    case 2601:
    case 2627:
      return new AppError("Cảnh báo overbooking: khung giờ này vừa được đặt bởi người khác.", "overbooking", "2601");
    default:
      break;
  }
  if (n === 50000 && /chong lan|trung/i.test(msg)) {
    return new AppError("Cảnh báo overbooking: khung giờ PT bị trùng/chồng lấn với lịch đã đặt.", "overbooking", "trigger");
  }
  if (n === 50000 && /chi nhanh/i.test(msg)) {
    return new AppError("Lịch hẹn phải đúng chi nhánh mà PT công tác tại ngày hẹn.", "rule", "trigger");
  }
  console.error("[sql]", n, msg);
  return new AppError("Lỗi cơ sở dữ liệu: " + msg, "server", String(n ?? ""));
}
