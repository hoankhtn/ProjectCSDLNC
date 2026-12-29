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

/** Chuyen loi tu SQL Server (THROW 510xx, RAISERROR cua trigger, unique index) thanh AppError. */
export function fromSql(e: unknown): AppError {
  if (e instanceof AppError) return e;
  const err = e as SqlErr;
  const n = err?.number ?? err?.originalError?.info?.number;
  const msg = err?.message ?? "Lỗi hệ thống";
  switch (n) {
    // Check-in (P1)
    case 51000:
      return new AppError("Hệ thống đang xử lý lượt check-in của hội viên, vui lòng thử lại.", "rule", "51000");
    case 51001:
      return new AppError("Thiết bị kiểm soát cửa không tồn tại.", "notfound", "51001");
    case 51002:
      return new AppError("Hội viên không tồn tại.", "notfound", "51002");
    case 51003:
      return new AppError("Từ chối vào cửa: Hội viên không có gói tập còn hiệu lực.", "rule", "51003");
    case 51004:
      return new AppError("Hội viên đang có một lượt check-in chưa check-out.", "rule", "51004");
    case 51005:
      return new AppError("Không tìm thấy lượt check-in đang mở để check-out.", "notfound", "51005");
    // Dat lich PT (P2)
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
    // Dieu chuyen nhan vien (P5)
    case 51020:
      return new AppError("Nhân viên không tồn tại.", "notfound", "51020");
    case 51021:
      return new AppError("Không thể điều chuyển nhân viên đã nghỉ việc.", "rule", "51021");
    case 51022:
      return new AppError("Chi nhánh mới không tồn tại.", "notfound", "51022");
    case 51023:
      return new AppError("Không tìm thấy giai đoạn công tác đang mở.", "rule", "51023");
    case 51024:
      return new AppError("Ngày điều chuyển phải sau ngày bắt đầu giai đoạn hiện tại.", "rule", "51024");
    case 51025:
      return new AppError("Chi nhánh và chức vụ mới không thay đổi so với hiện tại.", "rule", "51025");
    // Cap nhat luong (P5)
    case 51030:
      return new AppError("Mức lương mới phải lớn hơn 0.", "validation", "51030");
    case 51031:
      return new AppError("Nhân viên không tồn tại.", "notfound", "51031");
    case 51032:
      return new AppError("Không có dòng lương đang hiệu lực.", "rule", "51032");
    case 51033:
      return new AppError("Ngày hiệu lực mới phải sau ngày hiệu lực hiện tại.", "rule", "51033");
    // Tinh luong thang (P5)
    case 51040:
      return new AppError("Tháng tính lương không hợp lệ.", "validation", "51040");
    case 51041:
      return new AppError("Thiếu lịch sử công tác hoặc chính sách hoa hồng cho buổi PT trong kỳ.", "rule", "51041");
    // Thanh toan (P4)
    case 51050:
      return new AppError("Gói dịch vụ không tồn tại hoặc đã ngừng kinh doanh.", "rule", "51050");
    case 51051:
      return new AppError("Hội viên không tồn tại.", "notfound", "51051");
    case 51052:
      return new AppError("Nhân viên lập hóa đơn không hợp lệ.", "rule", "51052");
    case 51053:
      return new AppError("Chi nhánh không tồn tại.", "notfound", "51053");
    case 51054:
      return new AppError("Số tiền giảm giá không hợp lệ.", "validation", "51054");
    // Ton kho
    case 51060:
      return new AppError("Sản phẩm không tồn tại.", "notfound", "51060");
    case 51061:
      return new AppError("Chi nhánh không tồn tại.", "notfound", "51061");
    case 51062:
      return new AppError("Tồn kho tại chi nhánh không đủ để xuất / bán.", "rule", "51062");
    case 51063:
      return new AppError("Số lượng phải lớn hơn 0.", "validation", "51063");
    // Unique constraint
    case 2601:
    case 2627:
      if (/LSDiem_MaHD/i.test(msg)) return new AppError("Hóa đơn này đã được tích điểm trước đó (chống cộng trùng).", "rule", "2601");
      if (/LSCT/i.test(msg)) return new AppError("Nhân viên đã có một giai đoạn công tác đang mở.", "rule", "2601");
      if (/LSL/i.test(msg)) return new AppError("Nhân viên đã có một mức lương đang mở.", "rule", "2601");
      return new AppError("Cảnh báo overbooking: khung giờ này vừa được đặt bởi người khác.", "overbooking", "2601");
    default:
      break;
  }
  if (n === 50000 && /chong lan|trung/i.test(msg)) {
    if (/cong tac/i.test(msg)) return new AppError("Khoảng thời gian công tác bị chồng lấn với giai đoạn khác.", "rule", "trigger");
    if (/luong/i.test(msg)) return new AppError("Khoảng thời gian hiệu lực lương bị chồng lấn.", "rule", "trigger");
    return new AppError("Cảnh báo overbooking: khung giờ PT bị trùng/chồng lấn với lịch đã đặt.", "overbooking", "trigger");
  }
  if (n === 50000 && /chi nhanh/i.test(msg)) {
    return new AppError("Lịch hẹn phải đúng chi nhánh mà PT công tác tại ngày hẹn.", "rule", "trigger");
  }
  console.error("[sql]", n, msg);
  return new AppError("Lỗi cơ sở dữ liệu: " + msg, "server", String(n ?? ""));
}
