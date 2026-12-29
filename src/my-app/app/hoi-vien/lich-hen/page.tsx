import HistoryList from "@/components/HistoryList";
import { PageHead } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHead title="Lịch PT của tôi" sub="Các buổi tập 1-1 bạn đã đặt. Lịch chưa đến giờ có thể hủy, buổi đã hoàn thành có thể đánh giá HLV." />
      <HistoryList who="hoiVien" canCancel canRate />
    </>
  );
}
