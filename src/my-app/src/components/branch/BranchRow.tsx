import { Trash2 } from "lucide-react";
import type { KeyboardEvent } from "react";
import type { Branch } from "../../types/branch";
import { HoursBar } from "./HoursBar";
import { StatusBadge } from "./StatusBadge";

interface BranchRowProps {
  branch: Branch;
  selected: boolean;
  onSelect: (branch: Branch) => void;
  onDelete: (branch: Branch) => void;
}

export function BranchRow({ branch, selected, onSelect, onDelete }: BranchRowProps) {
  const openWithKeyboard = (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(branch);
    }
  };

  return (
    <tr
      className={`branch-row ${selected ? "row-selected" : ""}`}
      onClick={() => onSelect(branch)}
      onKeyDown={openWithKeyboard}
      tabIndex={0}
      aria-label={`Xem chi tiết ${branch.name}`}
    >
      <td className="code-cell">{branch.code}</td>
      <td className="branch-name-cell"><strong>{branch.name}</strong><span>{branch.address}</span></td>
      <td className="phone-cell">{branch.phone || "—"}</td>
      <td className="hours-cell">
        <span className="hours-text">{branch.openTime} - {branch.closeTime}</span>
        <HoursBar openTime={branch.openTime} closeTime={branch.closeTime} />
      </td>
      <td><span className="service-count">{branch.services.length} dịch vụ</span></td>
      <td><StatusBadge status={branch.status} /></td>
      <td>
        <button
          className="delete-icon-button"
          type="button"
          aria-label={`Xóa ${branch.name}`}
          onClick={(event) => {
            event.stopPropagation();
            onDelete(branch);
          }}
        >
          <Trash2 size={17} />
        </button>
      </td>
    </tr>
  );
}
