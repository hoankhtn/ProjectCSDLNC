import { Trash2 } from "lucide-react";
import type { Branch } from "../../types/branch";
import { EmptyState } from "../ui/EmptyState";
import { BranchRow } from "./BranchRow";
import { StatusBadge } from "./StatusBadge";

interface BranchTableProps {
  branches: Branch[];
  loading: boolean;
  selectedCode: string | null;
  onSelect: (branch: Branch) => void;
  onDelete: (branch: Branch) => void;
  onReset: () => void;
}

export function BranchTable({ branches, loading, selectedCode, onSelect, onDelete, onReset }: BranchTableProps) {
  if (loading) {
    return <div className="skeleton-list" aria-label="Đang tải danh sách chi nhánh" aria-busy="true">
      {Array.from({ length: 5 }, (_, index) => <div className="skeleton-row" key={index}><i /><i /><i /><i /></div>)}
    </div>;
  }
  if (branches.length === 0) return <EmptyState onReset={onReset} />;

  return (
    <>
      <div className="table-scroll">
        <table className="branch-table">
          <thead><tr>
            <th>Mã</th><th>Chi nhánh</th><th>Điện thoại</th><th>Giờ hoạt động</th><th>Dịch vụ</th><th>Trạng thái</th><th>Thao tác</th>
          </tr></thead>
          <tbody>{branches.map((branch) => (
            <BranchRow key={branch.code} branch={branch} selected={selectedCode === branch.code} onSelect={onSelect} onDelete={onDelete} />
          ))}</tbody>
        </table>
      </div>
      <div className="branch-cards">
        {branches.map((branch) => (
          <article className="branch-mobile-card" key={branch.code}>
            <div className="mobile-card-open" role="button" tabIndex={0} aria-label={`Xem chi tiết ${branch.name}`}
              onClick={() => onSelect(branch)} onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(branch);
                }
              }}>
              <div className="mobile-card-top"><span className="code-cell">{branch.code}</span><StatusBadge status={branch.status} /></div>
              <h3>{branch.name}</h3><p>{branch.address}</p>
              <div className="mobile-card-meta"><span>{branch.phone || "Chưa có số điện thoại"}</span><span>{branch.openTime} - {branch.closeTime}</span></div>
            </div>
            <div className="mobile-card-bottom">
              <span className="service-count">{branch.services.length} dịch vụ</span>
              <button className="delete-icon-button" type="button" aria-label={`Xóa ${branch.name}`} onClick={(event) => {
                event.stopPropagation();
                onDelete(branch);
              }}><Trash2 size={16} /></button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
