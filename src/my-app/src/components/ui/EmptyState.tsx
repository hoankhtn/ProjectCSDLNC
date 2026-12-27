import { SearchX } from "lucide-react";

export function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><SearchX size={24} /></span>
      <h3>Không tìm thấy chi nhánh phù hợp</h3>
      <p>Thử thay đổi từ khóa hoặc xóa các bộ lọc hiện tại.</p>
      <button className="text-button" type="button" onClick={onReset}>Xóa bộ lọc</button>
    </div>
  );
}
