import "server-only";
import type { Branch, BranchInput, BranchStatus, ServiceKey } from "../types/branch";
import { SERVICE_KEYS } from "../types/branch";
import { removeDiacritics } from "../utils/removeDiacritics";
import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "./prisma";

interface BranchDbRow {
  code: string;
  name: string;
  address: string | null;
  phone: string | null;
  openTime: string | null;
  closeTime: string | null;
  status: string;
  staffCount: number;
  upcomingPtBookings: number;
}

interface ServiceDbRow {
  code: string;
  name: string;
}

interface ServiceIdRow {
  MaDV: number;
  TenDV: string;
}

const SERVICE_ALIASES = new Map<string, ServiceKey>([
  ["gym", "Gym"],
  ["yoga", "Yoga"],
  ["groupx", "GroupX"],
  ["pt 1-1", "PT 1-1"],
  ["huan luyen vien ca nhan", "PT 1-1"],
  ["spa", "Spa"],
  ["sauna", "Sauna"],
]);

export class BranchRepositoryError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "BranchRepositoryError";
  }
}

function mapService(name: string): ServiceKey | undefined {
  return SERVICE_ALIASES.get(removeDiacritics(name).trim());
}

function toBranch(row: BranchDbRow, services: ServiceKey[]): Branch {
  return {
    code: row.code,
    name: row.name,
    address: row.address ?? "",
    phone: row.phone ?? "",
    openTime: row.openTime ?? "06:00",
    closeTime: row.closeTime ?? "22:00",
    services,
    status: row.status === "paused" ? "paused" : "active",
    staffCount: Number(row.staffCount),
    upcomingPtBookings: Number(row.upcomingPtBookings),
  };
}

async function findServiceIds(
  transaction: Prisma.TransactionClient,
  services: ServiceKey[],
): Promise<number[]> {
  const rows = await transaction.$queryRaw<ServiceIdRow[]>`
    SELECT MaDV, TenDV
    FROM dbo.DICH_VU
  `;
  const ids = new Map<ServiceKey, number>();

  for (const row of rows) {
    const service = mapService(row.TenDV);
    if (service && !ids.has(service)) ids.set(service, row.MaDV);
  }

  return services.map((service) => {
    const id = ids.get(service);
    if (id === undefined) {
      throw new BranchRepositoryError(`Database chưa có danh mục dịch vụ ${service}.`, 422);
    }
    return id;
  });
}

async function replaceServices(
  transaction: Prisma.TransactionClient,
  branchId: number,
  services: ServiceKey[],
): Promise<void> {
  const serviceIds = await findServiceIds(transaction, services);
  await transaction.$executeRaw`
    DELETE FROM dbo.CN_DICH_VU WHERE MaCN = ${branchId}
  `;
  for (const serviceId of serviceIds) {
    await transaction.$executeRaw`
      INSERT INTO dbo.CN_DICH_VU (MaCN, MaDV)
      VALUES (${branchId}, ${serviceId})
    `;
  }
}

export async function listBranches(): Promise<Branch[]> {
  const [rows, serviceRows] = await Promise.all([
    prisma.$queryRaw<BranchDbRow[]>`
      SELECT
        b.MaCNCode AS code,
        b.TenCN AS name,
        b.DiaChi AS address,
        b.SDT AS phone,
        CONVERT(VARCHAR(5), b.GioMoCua, 108) AS openTime,
        CONVERT(VARCHAR(5), b.GioDongCua, 108) AS closeTime,
        b.TrangThai AS status,
        (SELECT COUNT(*) FROM dbo.NHAN_VIEN nv
         WHERE nv.MaCN = b.MaCN AND nv.TrangThai = N'Dang lam') AS staffCount,
        (SELECT COUNT(*) FROM dbo.LICH_HEN_PT lh
         WHERE lh.MaCN = b.MaCN
           AND lh.TrangThai = N'DaDat'
           AND (
             lh.NgayGio > CONVERT(DATE, GETDATE())
             OR (
               lh.NgayGio = CONVERT(DATE, GETDATE())
               AND lh.GioBatDau >= CONVERT(TIME(0), GETDATE())
             )
           )) AS upcomingPtBookings
      FROM dbo.CHI_NHANH b
      WHERE b.TrangThai <> N'deleted'
      ORDER BY b.MaCN
    `,
    prisma.$queryRaw<ServiceDbRow[]>`
      SELECT b.MaCNCode AS code, d.TenDV AS name
      FROM dbo.CN_DICH_VU cdv
      INNER JOIN dbo.CHI_NHANH b ON b.MaCN = cdv.MaCN
      INNER JOIN dbo.DICH_VU d ON d.MaDV = cdv.MaDV
      WHERE b.TrangThai <> N'deleted'
    `,
  ]);

  const servicesByCode = new Map<string, Set<ServiceKey>>();
  for (const row of serviceRows) {
    const service = mapService(row.name);
    if (!service) continue;
    const services = servicesByCode.get(row.code) ?? new Set<ServiceKey>();
    services.add(service);
    servicesByCode.set(row.code, services);
  }

  return rows.map((row) => toBranch(row, [...(servicesByCode.get(row.code) ?? [])]));
}

export async function createBranch(input: BranchInput): Promise<Branch> {
  await prisma.$transaction(async (transaction) => {
    const duplicate = await transaction.$queryRaw<Array<{ MaCN: number }>>`
      SELECT MaCN FROM dbo.CHI_NHANH WHERE MaCNCode = ${input.code}
    `;
    if (duplicate.length) {
      throw new BranchRepositoryError("Mã chi nhánh này đã tồn tại.", 409);
    }

    const [inserted] = await transaction.$queryRaw<Array<{ MaCN: number }>>`
      INSERT INTO dbo.CHI_NHANH
        (MaCNCode, TenCN, DiaChi, SDT, GioMoCua, GioDongCua, TrangThai)
      OUTPUT INSERTED.MaCN
      VALUES (
        ${input.code}, ${input.name.trim()}, ${input.address.trim()},
        ${input.phone || null}, CONVERT(TIME(0), ${input.openTime}),
        CONVERT(TIME(0), ${input.closeTime}), N'active'
      )
    `;
    if (!inserted) throw new Error("Không thể tạo chi nhánh trong database.");
    await replaceServices(transaction, inserted.MaCN, input.services);
  });

  const created = (await listBranches()).find((branch) => branch.code === input.code);
  if (!created) throw new Error("Đã tạo chi nhánh nhưng không thể tải lại dữ liệu.");
  return created;
}

export async function updateBranch(code: string, input: BranchInput): Promise<Branch> {
  await prisma.$transaction(async (transaction) => {
    const [branch] = await transaction.$queryRaw<Array<{ MaCN: number }>>`
      SELECT MaCN FROM dbo.CHI_NHANH
      WHERE MaCNCode = ${code} AND TrangThai <> N'deleted'
    `;
    if (!branch) throw new BranchRepositoryError(`Không tìm thấy chi nhánh ${code}.`, 404);

    await transaction.$executeRaw`
      UPDATE dbo.CHI_NHANH
      SET TenCN = ${input.name.trim()},
          DiaChi = ${input.address.trim()},
          SDT = ${input.phone || null},
          GioMoCua = CONVERT(TIME(0), ${input.openTime}),
          GioDongCua = CONVERT(TIME(0), ${input.closeTime})
      WHERE MaCN = ${branch.MaCN}
    `;
    await replaceServices(transaction, branch.MaCN, input.services);
  });

  const updated = (await listBranches()).find((branch) => branch.code === code);
  if (!updated) throw new Error("Đã cập nhật chi nhánh nhưng không thể tải lại dữ liệu.");
  return updated;
}

export async function setBranchStatus(code: string, status: BranchStatus): Promise<Branch> {
  const result = await prisma.$executeRaw`
    UPDATE dbo.CHI_NHANH
    SET TrangThai = ${status}
    WHERE MaCNCode = ${code} AND TrangThai <> N'deleted'
  `;
  if (result === 0) throw new BranchRepositoryError(`Không tìm thấy chi nhánh ${code}.`, 404);

  const updated = (await listBranches()).find((branch) => branch.code === code);
  if (!updated) throw new Error("Đã cập nhật trạng thái nhưng không thể tải lại dữ liệu.");
  return updated;
}

export async function deleteBranch(code: string): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const [branch] = await transaction.$queryRaw<Array<{ MaCN: number }>>`
      SELECT MaCN FROM dbo.CHI_NHANH
      WHERE MaCNCode = ${code} AND TrangThai <> N'deleted'
    `;
    if (!branch) throw new BranchRepositoryError(`Không tìm thấy chi nhánh ${code}.`, 404);

    const [references] = await transaction.$queryRaw<Array<{ referenceCount: bigint }>>`
      SELECT
        (SELECT COUNT_BIG(*) FROM dbo.CHECK_IN WHERE MaCN = ${branch.MaCN}) +
        (SELECT COUNT_BIG(*) FROM dbo.CHI_TIET_HOA_HONG WHERE MaCN = ${branch.MaCN}) +
        (SELECT COUNT_BIG(*) FROM dbo.HOA_DON WHERE MaCN = ${branch.MaCN}) +
        (SELECT COUNT_BIG(*) FROM dbo.LICH_HEN_PT WHERE MaCN = ${branch.MaCN}) +
        (SELECT COUNT_BIG(*) FROM dbo.LICH_SU_CONG_TAC WHERE MaCN = ${branch.MaCN}) +
        (SELECT COUNT_BIG(*) FROM dbo.NHAN_VIEN WHERE MaCN = ${branch.MaCN}) +
        (SELECT COUNT_BIG(*) FROM dbo.TH_DOANH_THU_NGAY WHERE MaCN = ${branch.MaCN}) +
        (SELECT COUNT_BIG(*) FROM dbo.THIET_BI WHERE MaCN = ${branch.MaCN}) +
        (SELECT COUNT_BIG(*) FROM dbo.TON_KHO WHERE MaCN = ${branch.MaCN})
        AS referenceCount
    `;
    if (Number(references?.referenceCount ?? BigInt(0)) > 0) {
      throw new BranchRepositoryError(
        "Không thể xóa chi nhánh đang có dữ liệu nhân viên, lịch hẹn hoặc giao dịch liên quan.",
        409,
      );
    }

    await transaction.$executeRaw`
      DELETE FROM dbo.CN_DICH_VU WHERE MaCN = ${branch.MaCN}
    `;
    await transaction.$executeRaw`
      DELETE FROM dbo.CHI_NHANH WHERE MaCN = ${branch.MaCN}
    `;
  });
}

export function isBranchInput(value: unknown): value is BranchInput {
  if (typeof value !== "object" || value === null) return false;
  const input = value as Record<string, unknown>;
  return typeof input.code === "string"
    && typeof input.name === "string"
    && typeof input.address === "string"
    && typeof input.phone === "string"
    && typeof input.openTime === "string"
    && typeof input.closeTime === "string"
    && Array.isArray(input.services)
    && input.services.every(
      (service): service is ServiceKey =>
        typeof service === "string" && SERVICE_KEYS.includes(service as ServiceKey),
    );
}
