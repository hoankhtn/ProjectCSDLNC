import HistoryList from "@/components/HistoryList";
import { PageHead } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHead title="Lịch PT của tôi" sub="Các buổi tập 1-1 bạn đã đặt. Lịch chưa đến giờ có thể hủy." />
      <HistoryList who="hoiVien" canCancel />
    </>
  );
}
