import ReceptionBooking from "@/components/ReceptionBooking";

export default async function ReceptionBookingPage({ searchParams }: { searchParams: Promise<{ maHV?: string }> }) {
  const { maHV } = await searchParams;
  return <ReceptionBooking memberId={maHV} />;
}
