"use client";

import { useState } from "react";
import { ArrowUpRight, CalendarDays, Clock3, MapPin, Pencil, Phone, Users, X } from "lucide-react";
import type { Branch, BranchStatus } from "../../types/branch";
import { Chip } from "../ui/Chip";
import { Drawer } from "../ui/Drawer";
import { Modal } from "../ui/Modal";
import { HoursBar } from "./HoursBar";
import { StatusBadge } from "./StatusBadge";

interface BranchDrawerProps {
  branch: Branch;
  onClose: () => void;
  onEdit: () => void;
  onStatusChange: (status: BranchStatus) => Promise<void>;
}

export function BranchDrawer({ branch, onClose, onEdit, onStatusChange }: BranchDrawerProps) {
  const [confirming, setConfirming] = useState(false);
  const [updating, setUpdating] = useState(false);
  const nextStatus: BranchStatus = branch.status === "active" ? "paused" : "active";
  const statusLabel = nextStatus === "active" ? "Kích hoạt lại" : "Ngừng hoạt động";

  const confirmStatus = async () => {
    setUpdating(true);
    try {
      await onStatusChange(nextStatus);
      setConfirming(false);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <>
      <Drawer label={`Chi tiết ${branch.name}`} onClose={onClose}>
        <div className="drawer-topline"><span className="drawer-code">{branch.code}</span>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Đóng chi tiết"><X size={20} /></button>
        </div>
        <div className="drawer-title"><h2>{branch.name}</h2><StatusBadge status={branch.status} /></div>
        <div className="drawer-content">
          <section className="detail-block">
            <h3>Thông tin chi nhánh</h3>
            <div className="detail-line"><MapPin size={18} /><div><span>Địa chỉ</span><strong>{branch.address}</strong></div></div>
            <div className="detail-line"><Phone size={18} /><div><span>Điện thoại</span><strong className="mono-text">{branch.phone || "Chưa cập nhật"}</strong></div></div>
          </section>
          <section className="detail-block">
            <h3>Giờ hoạt động</h3>
            <div className="detail-hours-label"><Clock3 size={17} />{branch.openTime} đến {branch.closeTime}<span>Hằng ngày</span></div>
            <HoursBar openTime={branch.openTime} closeTime={branch.closeTime} large />
          </section>
          <section className="detail-block">
            <h3>Dịch vụ và tiện ích <span>{branch.services.length}</span></h3>
            <div className="drawer-chips">{branch.services.map((service) => <Chip key={service}>{service}</Chip>)}</div>
          </section>
          <section className="detail-block">
            <h3>Hoạt động hiện tại</h3>
            <div className="activity-stats">
              <div><Users size={18} /><span>Nhân viên</span><strong>{branch.staffCount}</strong></div>
              <div><CalendarDays size={18} /><span>Lịch hẹn PT sắp tới</span><strong>{branch.upcomingPtBookings}<ArrowUpRight size={14} /></strong></div>
            </div>
          </section>
        </div>
        <footer className="drawer-footer">
          <button className="button button-primary" type="button" onClick={onEdit}><Pencil size={16} />Sửa thông tin</button>
          <button className={`button ${nextStatus === "active" ? "button-success" : "button-pause"}`} type="button" onClick={() => setConfirming(true)}>
            {statusLabel}
          </button>
        </footer>
      </Drawer>
      {confirming && (
        <Modal title={statusLabel} onClose={() => setConfirming(false)} size="small">
          <div className="confirm-content"><span className="confirm-icon"><Clock3 size={21} /></span>
            <p>{nextStatus === "paused" ? `Bạn có chắc muốn tạm ngừng ${branch.name}?` : `Kích hoạt lại ${branch.name} để tiếp tục phục vụ hội viên?`}</p>
          </div>
          <footer className="modal-footer confirm-footer">
            <button type="button" className="button button-outline" onClick={() => setConfirming(false)}>Hủy</button>
            <button type="button" className={`button ${nextStatus === "active" ? "button-success" : "button-danger"}`} onClick={() => void confirmStatus()} disabled={updating}>
              {updating ? "Đang cập nhật..." : statusLabel}
            </button>
          </footer>
        </Modal>
      )}
    </>
  );
}
