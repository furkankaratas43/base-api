import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import app from '@/app';
import env from '@/config/env';
import { prisma } from '@/utils/prisma';
import { redisClient } from '@/config/redis';
import { cache } from '@/middlewares/cache.middleware';

afterEach(() => vi.restoreAllMocks());

describe('Sağlık kontrolü', () => {
    it('GET /api/health/live süreç ayaktaysa 200 döner', async () => {
        const res = await request(app).get('/api/health/live');
        expect(res.status).toBe(200);
        expect(res.body.data).toEqual({ status: 'ok' });
    });

    it('GET /api/health veritabanı ve Redis çalışıyorsa 200 döner', async () => {
        const res = await request(app).get('/api/health');
        expect(res.status).toBe(200);
        expect(res.body.data.status).toBe('ok');
        expect(res.body.data.checks).toEqual({ database: 'up', redis: 'up' });
    });

    it('Redis yanıt vermezse 503 ve degraded döner', async () => {
        vi.spyOn(redisClient, 'ping').mockRejectedValue(new Error('bağlantı yok'));
        const res = await request(app).get('/api/health');
        expect(res.status).toBe(503);
        expect(res.body.data.status).toBe('degraded');
        expect(res.body.data.checks).toEqual({ database: 'up', redis: 'down' });
    });

    it('veritabanı hata verirse 503 döner', async () => {
        vi.spyOn(prisma, '$queryRaw').mockRejectedValue(new Error('bağlantı yok'));
        const res = await request(app).get('/api/health');
        expect(res.status).toBe(503);
        expect(res.body.data.checks).toEqual({ database: 'down', redis: 'up' });
    });

    it('sağlık uçları rate limite takılmaz', async () => {
        const statuses = new Set<number>();
        for (let i = 0; i < 110; i++) {
            statuses.add((await request(app).get('/api/health/live')).status);
        }
        expect([...statuses]).toEqual([200]);
    });
});

describe('Redis kapalıyken önbellek middleware', () => {
    const makeApp = () => {
        const a = express();
        a.get('/veri', cache(60), (_req, res) => { res.json({ ok: true }); });
        return a;
    };

    it('Redis okuması takılırsa istek beklemeden önbelleksiz yanıtlanır', async () => {
        vi.spyOn(redisClient, 'get').mockImplementation(() => new Promise(() => {}) as never);
        const started = Date.now();
        const res = await request(makeApp()).get('/veri');
        expect(res.status).toBe(200);
        expect(res.headers['x-cache']).toBe('BYPASS');
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it('Redis yazması başarısız olsa bile yanıt döner ve süreç çökmez', async () => {
        vi.spyOn(redisClient, 'get').mockResolvedValue(null);
        vi.spyOn(redisClient, 'set').mockRejectedValue(new Error('yazılamadı') as never);
        const res = await request(makeApp()).get('/veri');
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok: true });
    });
});

describe('Redis kapalıyken kayıt', () => {
    it('e-posta kuyruğuna ekleme takılırsa kayıt yine de 201 döner', async () => {
        const { emailQueue } = await import('@/utils/queues/emailQueue');
        vi.spyOn(emailQueue, 'add').mockImplementation(() => new Promise(() => {}) as never);
        const mutableEnv = env as unknown as { emailEnqueueTimeoutMs: number };
        const original = mutableEnv.emailEnqueueTimeoutMs;
        mutableEnv.emailEnqueueTimeoutMs = 100;
        try {
            const res = await request(app)
                .post('/api/auth/register')
                .send({ email: 'redis-kapali@ornek.com', password: 'GucluBirSifre123!' });
            expect(res.status).toBe(201);
        } finally {
            mutableEnv.emailEnqueueTimeoutMs = original;
        }
    });
});
