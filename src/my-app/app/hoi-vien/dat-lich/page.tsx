"use client";
import BookingForm from "@/components/BookingForm";
import { useApi } from "@/lib/client";
import type { Me } from "@/lib/types";

export default function Page() {
  const { data: me } = useApi<Me>("/api/auth/toi");
  if (!me?.maHV) return null;
  return (
    <BookingForm
      fixedMember={{ maHV: me.maHV, hoTen: me.hoTen, sdt: null, email: null, tenHang: null }}
      historyHref={() => "/hoi-vien/lich-hen"}
    />
  );
}
