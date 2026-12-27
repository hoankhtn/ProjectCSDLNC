import { PrismaClient } from "@/generated/prisma/client";

// Một PrismaClient dùng chung (tránh tạo nhiều kết nối khi hot-reload ở `next dev`)
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
