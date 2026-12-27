import type { Branch } from "../types/branch";

export function nextBranchCode(branches: Branch[]): string {
  const maxNumber = branches.reduce((max, branch) => {
    const match = /^CN(\d+)$/.exec(branch.code);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);

  return `CN${String(maxNumber + 1).padStart(2, "0")}`;
}
