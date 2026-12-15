import { Check, Pause } from "lucide-react";
import type { BranchStatus } from "../../types/branch";

export function StatusBadge({ status }: { status: BranchStatus }) {
  const active = status === "active";
  return (
    <span className={`status-badge ${active ? "status-active" : "status-paused"}`}>
      {active ? <Check size={12} /> : <Pause size={11} />}
      {active ? "Đang hoạt động" : "Tạm ngừng"}
    </span>
  );
}
