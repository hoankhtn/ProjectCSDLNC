import type { Branch, BranchInput, BranchStatus } from "../types/branch";
import type { BranchErrors } from "../utils/validateBranch";

interface ApiErrorBody {
  message?: unknown;
  fieldErrors?: unknown;
}

export class BranchApiError extends Error {
  constructor(message: string, readonly fieldErrors?: BranchErrors) {
    super(message);
    this.name = "BranchApiError";
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return typeof value === "object" && value !== null;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (response.status === 204) return undefined as T;

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new BranchApiError(`Yêu cầu thất bại (${response.status}).`);
    }
    throw new BranchApiError("Server trả về dữ liệu không hợp lệ.");
  }

  if (!response.ok) {
    const body = isApiErrorBody(payload) ? payload : {};
    const message = typeof body.message === "string" ? body.message : "Không thể hoàn tất yêu cầu.";
    const fieldErrors = isApiErrorBody(body.fieldErrors)
      ? body.fieldErrors as BranchErrors
      : undefined;
    throw new BranchApiError(message, fieldErrors);
  }

  return payload as T;
}

export const branchService = {
  list(): Promise<Branch[]> {
    return request<Branch[]>("/api/branches");
  },

  create(input: BranchInput): Promise<Branch> {
    return request<Branch>("/api/branches", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  update(code: string, input: BranchInput): Promise<Branch> {
    return request<Branch>(`/api/branches/${encodeURIComponent(code)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  setStatus(code: string, status: BranchStatus): Promise<Branch> {
    return request<Branch>(`/api/branches/${encodeURIComponent(code)}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  remove(code: string): Promise<void> {
    return request<void>(`/api/branches/${encodeURIComponent(code)}`, {
      method: "DELETE",
    });
  },
};
