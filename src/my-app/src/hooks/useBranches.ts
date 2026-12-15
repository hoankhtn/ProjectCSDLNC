"use client";

import { useEffect, useState } from "react";
import { branchService } from "../services/branchService";
import type { Branch, BranchInput, BranchStatus } from "../types/branch";

export function useBranches() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void branchService.list().then((items) => {
      if (active) setBranches(items);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Không thể tải danh sách chi nhánh.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const create = async (input: BranchInput) => {
    const created = await branchService.create(input);
    setBranches((current) => [created, ...current]);
    return created;
  };

  const update = async (code: string, input: BranchInput) => {
    const updated = await branchService.update(code, input);
    setBranches((current) => current.map((branch) => (branch.code === code ? updated : branch)));
    return updated;
  };

  const setStatus = async (code: string, status: BranchStatus) => {
    const updated = await branchService.setStatus(code, status);
    setBranches((current) => current.map((branch) => (branch.code === code ? updated : branch)));
    return updated;
  };

  const remove = async (code: string) => {
    await branchService.remove(code);
    setBranches((current) => current.filter((branch) => branch.code !== code));
  };

  return { branches, loading, error, create, update, setStatus, remove };
}
