"use client";
import BookingForm from "@/components/BookingForm";
import { useBranch, BranchBar } from "@/components/BranchContext";

export default function BranchBookingPage() {
  const { maCN, canSwitchBranch } = useBranch();
  return (
    <>
      <BranchBar extra={<span className="text-xs font-semibold text-gold-deep">Vấn đề 2: Chống Overbooking 3 lớp</span>} />
      <BookingForm
        fixedMaCN={canSwitchBranch ? undefined : maCN}
        historyHref={(maHV) => `/chi-nhanh/lich-su?maHV=${maHV}`}
        showRaceTest
      />
    </>
  );
}
