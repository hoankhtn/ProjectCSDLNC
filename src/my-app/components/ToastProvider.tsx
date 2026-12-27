"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

type T = { id: number; kind: "ok" | "err"; text: string };
const Ctx = createContext<(kind: T["kind"], text: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

type SalesToastDetail = { msg: string; err: boolean };

export function toast(msg: string, err = false) {
  window.dispatchEvent(new CustomEvent<SalesToastDetail>("app:toast", { detail: { msg, err } }));
}

export function ToastHost() {
  const [item, setItem] = useState<(SalesToastDetail & { show: boolean }) | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<SalesToastDetail>).detail;
      setItem({ ...detail, show: true });
      clearTimeout(timer);
      timer = setTimeout(() => setItem((current) => (current ? { ...current, show: false } : current)), 3200);
    };
    window.addEventListener("app:toast", onToast);
    return () => {
      window.removeEventListener("app:toast", onToast);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className={`toast${item?.show ? " show" : ""}${item?.err ? " err" : ""}`} role="status" aria-live="polite">
      {item?.msg}
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const push = useCallback((kind: T["kind"], text: string) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, kind, text }]);
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 4500);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex w-[min(92vw,360px)] flex-col gap-2" role="status" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            className={`pop rounded-lg border px-4 py-3 text-sm shadow-lg ${
              t.kind === "ok" ? "border-gold bg-ink text-white" : "border-danger bg-danger-wash text-danger"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
