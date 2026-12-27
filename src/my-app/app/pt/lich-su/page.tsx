import HistoryList from "@/components/HistoryList";
import { PageHead } from "@/components/ui";

export default function Page() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHead title="Lịch sử buổi tập" sub="Tất cả buổi tập 1-1 bạn đã dạy hoặc được đặt." />
      <HistoryList who="pt" canCancel={false} />
    </div>
  );
}
