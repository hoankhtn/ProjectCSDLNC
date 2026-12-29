"use client";
import { createContext, useContext, useState } from "react";
import { useApi } from "@/lib/client";
import type { ChiNhanh, Me } from "@/lib/types";

type Ctx = {
  user: Me;
  branches: ChiNhanh[];
  maCN: number;
  setMaCN: (id: number) => void;
  tenCN: string;
  canSwitchBranch: boolean;
};

const BranchCtx = createContext<Ctx | null>(null);

export function BranchProvider({ user, initialMaCN, children }: { user: Me; initialMaCN?: number; children: React.ReactNode }) {
  const { data: branches } = useApi<ChiNhanh[]>("/api/chi-nhanh");
  const canSwitch = user.vaiTro === "BanGiamDoc";
  const [selected, setSelected] = useState<number>(canSwitch ? (initialMaCN || user.maCN || 1) : (user.maCN || 1));

  const effectiveSelected = canSwitch ? selected : (user.maCN || 1);
  const active = branches?.find((b) => b.maCN === effectiveSelected) ?? branches?.[0];
  const maCN = active?.maCN ?? effectiveSelected;
  const tenCN = active?.tenCN ?? user.tenCN ?? `Chi nhánh #${maCN}`;

  return (
    <BranchCtx.Provider value={{ user, branches: branches ?? [], maCN, setMaCN: (id) => canSwitch && setSelected(id), tenCN, canSwitchBranch: canSwitch }}>
      {children}
    </BranchCtx.Provider>
  );
}

export function useBranch() {
  const c = useContext(BranchCtx);
  if (!c) throw new Error("useBranch phải nằm trong BranchProvider");
  return c;
}

export function BranchBar({ extra }: { extra?: React.ReactNode }) {
  const { branches, maCN, setMaCN, tenCN, canSwitchBranch } = useBranch();
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold/40 bg-gold-wash/60 px-4 py-2.5 text-sm">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="rounded bg-ink px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-gold-bright">Cấp Chi nhánh</span>
        {canSwitchBranch ? (
          <select
            aria-label="Chọn chi nhánh"
            className="field !w-auto !py-1 font-semibold"
            value={maCN}
            onChange={(e) => setMaCN(Number(e.target.value))}
          >
            {branches.map((b) => <option key={b.maCN} value={b.maCN}>{b.tenCN}</option>)}
          </select>
        ) : (
          <span className="font-bold text-ink">{tenCN}</span>
        )}
      </div>
      {extra}
    </div>
  );
}
