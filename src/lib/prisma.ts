import { PrismaClient } from "@prisma/client";
// Keep zero-config deployments functional. Production can override this with
// a persistent SQLite volume path such as file:/data/ics-auto.db.
process.env.DATABASE_URL ||= "file:./dev.db";
const globalForPrisma = global as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient(); if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
