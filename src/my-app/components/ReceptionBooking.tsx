"use client";

import BookingForm from "@/components/BookingForm";
import { Alert, Empty } from "@/components/ui";
import { useApi } from "@/lib/client";
import type { HoiVien } from "@/lib/types";

export default function ReceptionBooking({ memberId }: { memberId?: string }) {
  const validId = memberId && /^\d+$/.test(memberId) ? memberId : null;
  const { data: members, error, loading } = useApi<HoiVien[]>(validId ? `/api/hoi-vien?q=${encodeURIComponent(validId)}` : null);
  const member = members?.find((item) => String(item.maHV) === validId);

  if (memberId && !validId) return <div className="mx-auto max-w-6xl"><Alert kind="err">Mã hội viên không hợp lệ.</Alert></div>;
  if (validId && loading) return <div className="mx-auto max-w-6xl"><section className="portal-panel"><Empty>Đang tải thông tin hội viên…</Empty></section></div>;
  if (validId && error) return <div className="mx-auto max-w-6xl"><Alert kind="err">{error}</Alert></div>;
  if (validId && !member) return <div className="mx-auto max-w-6xl"><Alert kind="err">Không tìm thấy hội viên cần đặt lịch.</Alert></div>;

  return <BookingForm initialMember={member} historyHref={(maHV) => `/le-tan/lich-su?maHV=${maHV}`} />;
}
