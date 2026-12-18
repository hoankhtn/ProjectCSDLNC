"use client";

import { useEffect, useState } from "react";

type ToastDetail = { msg: string; err: boolean };

/** Gọi từ bất kỳ client component nào: toast("Đã lưu") hoặc toast("Lỗi", true) */
export function toast(msg: string, err = false) {
  window.dispatchEvent(new CustomEvent<ToastDetail>("app:toast", { detail: { msg, err } }));
}

export function ToastHost() {
  const [t, setT] = useState<(ToastDetail & { show: boolean }) | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onToast = (e: Event) => {
      const d = (e as CustomEvent<ToastDetail>).detail;
      setT({ ...d, show: true });
      clearTimeout(timer);
      timer = setTimeout(() => setT((x) => (x ? { ...x, show: false } : x)), 3200);
    };
    window.addEventListener("app:toast", onToast);
    return () => {
      window.removeEventListener("app:toast", onToast);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className={`toast${t?.show ? " show" : ""}${t?.err ? " err" : ""}`} role="status" aria-live="polite">
      {t?.msg}
    </div>
  );
}
