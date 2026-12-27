"use client";

import type { ReactNode } from "react";
import { useDialogBehavior } from "../../hooks/useDialogBehavior";

interface DrawerProps {
  label: string;
  onClose: () => void;
  children: ReactNode;
}

export function Drawer({ label, onClose, children }: DrawerProps) {
  const dialogRef = useDialogBehavior(true, onClose);

  return (
    <div className="overlay drawer-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <aside ref={dialogRef} className="detail-drawer" role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </aside>
    </div>
  );
}
