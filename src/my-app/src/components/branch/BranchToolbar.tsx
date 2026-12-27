import { Search, SlidersHorizontal } from "lucide-react";
import { SERVICE_KEYS, type BranchStatus, type ServiceKey } from "../../types/branch";

interface BranchToolbarProps {
  search: string;
  onSearch: (value: string) => void;
  status: BranchStatus | "all";
  onStatus: (value: BranchStatus | "all") => void;
  service: ServiceKey | "all";
  onService: (value: ServiceKey | "all") => void;
}

export function BranchToolbar({ search, onSearch, status, onStatus, service, onService }: BranchToolbarProps) {
  return (
    <div className="toolbar">
      <label className="search-field">
        <Search size={18} />
        <span className="sr-only">Tìm kiếm chi nhánh</span>
        <input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Tìm theo mã, tên hoặc địa chỉ chi nhánh..." />
      </label>
      <label className="select-field">
        <SlidersHorizontal size={16} />
        <span className="sr-only">Lọc theo trạng thái</span>
        <select value={status} onChange={(event) => onStatus(event.target.value as BranchStatus | "all")}>
          <option value="all">Mọi trạng thái</option>
          <option value="active">Đang hoạt động</option>
          <option value="paused">Tạm ngừng</option>
        </select>
      </label>
      <label className="select-field service-select">
        <span className="sr-only">Lọc theo dịch vụ</span>
        <select value={service} onChange={(event) => onService(event.target.value as ServiceKey | "all")}>
          <option value="all">Mọi dịch vụ</option>
          {SERVICE_KEYS.map((key) => <option value={key} key={key}>{key}</option>)}
        </select>
      </label>
    </div>
  );
}
