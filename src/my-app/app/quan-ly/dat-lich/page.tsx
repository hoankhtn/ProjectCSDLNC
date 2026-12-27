"use client";
import BookingForm from "@/components/BookingForm";

export default function Page() {
  return <BookingForm historyHref={(id) => `/quan-ly/lich-su?maHV=${id}`} />;
}
