import { AlertTriangle } from "lucide-react";
import type { Branch } from "../../types/branch";
import { Modal } from "../ui/Modal";

interface ConfirmDeleteModalProps {
  branch: Branch;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({ branch, onClose, onConfirm }: ConfirmDeleteModalProps) {
  return (
    <Modal title={`Xóa chi nhánh ${branch.name}?`} onClose={onClose} size="small">
      <div className="confirm-content">
        <span className="confirm-icon"><AlertTriangle size={21} /></span>
        <p>Hành động này sẽ xóa vĩnh viễn chi nhánh <strong>{branch.code}</strong> khỏi danh sách quản lý và không thể hoàn tác.</p>
      </div>
      <footer className="modal-footer confirm-footer">
        <button type="button" className="button button-outline" onClick={onClose}>Hủy</button>
        <button type="button" className="button button-danger" onClick={onConfirm}>Xóa chi nhánh</button>
      </footer>
    </Modal>
  );
}
