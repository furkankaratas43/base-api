import { prisma } from '@/utils/prisma';
import { redisClient } from '@/config/redis';
import { withTimeout } from '@/utils/withTimeout';

const CHECK_TIMEOUT_MS = 2000;

type CheckStatus = 'up' | 'down';

async function check(name: string, fn: () => Promise<unknown>): Promise<CheckStatus> {
    try {
        await withTimeout(fn(), CHECK_TIMEOUT_MS, name);
        return 'up';
    } catch {
        return 'down';
    }
}

export const healthService = {
    // Bağımlılıkların hepsi çalışıyorsa status "ok", biri bile kapalıysa "degraded"
    async check() {
        const [database, redis] = await Promise.all([
            check('Veritabanı', () => prisma.$queryRaw`SELECT 1`),
            check('Redis', async () => {
                if ((await redisClient.ping()) !== 'PONG') throw new Error('Beklenmeyen Redis yanıtı');
            }),
        ]);
        const healthy = database === 'up' && redis === 'up';
        return {
            healthy,
            body: {
                status: healthy ? 'ok' : 'degraded',
                uptime: Math.round(process.uptime()),
                checks: { database, redis },
            },
        };
    },
};
