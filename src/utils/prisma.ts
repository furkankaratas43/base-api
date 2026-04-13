import { PrismaClient } from '@/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import env from "@/config/env";

// Geliştirme ortamında (hot-reload sebebiyle) birden fazla Prisma instance'ı oluşmasını engellemek için global objeyi kullanıyoruz
const globalForPrisma = global as unknown as { prisma: PrismaClient };

function createPrismaClient() {
    const adapter = new PrismaPg({
        connectionString: env.databaseUrl!,
    })
    return new PrismaClient({ adapter, log: env.isDev ? ['query', 'error', 'warn'] : ['error'], })
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (!env.isProd) globalForPrisma.prisma = prisma;