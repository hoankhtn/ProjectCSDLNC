"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { useDialogBehavior } from "../../hooks/useDialogBehavior";

interface ModalProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  size?: "regular" | "small";
}

export function Modal({ title, subtitle, onClose, children, size = "regular" }: ModalProps) {
  const dialogRef = useDialogBehavior(true, onClose);

  return (
    <div className="overlay modal-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        ref={dialogRef}
        className={`modal-panel ${size === "small" ? "modal-small" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="modal-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Đóng">
            <X size={19} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
