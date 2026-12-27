import HistoryList from "@/components/HistoryList";
import { PageHead } from "@/components/ui";

export default async function ReceptionHistoryPage({ searchParams }: { searchParams: Promise<{ maHV?: string }> }) {
  const { maHV } = await searchParams;
  return (
    <div className="mx-auto max-w-6xl">
      <PageHead title="Lịch hẹn chi nhánh" sub="Tra cứu và xử lý lịch hẹn tại chi nhánh của bạn." />
      <HistoryList who="leTan" canCancel memberId={maHV} />
    </div>
  );
}
