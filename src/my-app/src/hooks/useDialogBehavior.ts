"use client";

import { useEffect, useRef } from "react";

const dialogStack: Array<{ element: HTMLDivElement; onClose: () => void }> = [];

export function useDialogBehavior(open: boolean, onClose: () => void) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const activeDialog = { element: dialog, onClose: () => onCloseRef.current() };
    dialogStack.push(activeDialog);
    const focusable = () =>
      dialog?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
    focusable()?.[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (dialogStack[dialogStack.length - 1]?.element !== dialog) return;
      if (event.key === "Escape") {
        event.stopPropagation();
        event.stopImmediatePropagation();
        activeDialog.onClose();
      }
      if (event.key !== "Tab") return;
      const elements = focusable();
      if (!elements?.length) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      const index = dialogStack.indexOf(activeDialog);
      if (index >= 0) dialogStack.splice(index, 1);
      previousFocus?.focus();
    };
  }, [open]);

  return dialogRef;
}
