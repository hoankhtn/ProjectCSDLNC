"use client";

import { useEffect } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";

interface ToastProps {
  message: string;
  type?: "success" | "error";
  onClose: () => void;
}

export function Toast({ message, type = "success", onClose }: ToastProps) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 3000);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`toast ${type === "error" ? "toast-error" : ""}`} role={type === "error" ? "alert" : "status"} aria-live="polite">
      {type === "error" ? <CircleAlert size={20} /> : <CheckCircle2 size={20} />}
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Đóng thông báo"><X size={17} /></button>
    </div>
  );
}
