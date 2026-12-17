import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import argon2 from 'argon2';
import app from '@/app';
import env from '@/config/env';
import { prisma } from '@/utils/prisma';
import { emailQueue } from '@/utils/queues/emailQueue';

// Gerçek kuyruk ve SMTP yerine sahte kuyruk: e-postaya giden token'ı yakalayıp doğrulayabilmek için
vi.mock('@/utils/queues/emailQueue', () => ({
    emailQueue: { add: vi.fn() },
}));

const addMock = vi.mocked(emailQueue.add);
const sha256 = (v: string) => crypto.createHash('sha256').update(v).digest('hex');
const PASSWORD = 'DogruSifre123!';
const NEW_PASSWORD = 'YeniSifre456!';

async function createUser(overrides: Record<string, unknown> = {}) {
    return prisma.user.create({
        data: {
            email: `u${crypto.randomUUID()}@ornek.com`,
            password: await argon2.hash(PASSWORD),
            ...overrides,
        },
    });
}

// Kuyruğa eklenen son e-posta işinin token'ı
const lastMailToken = (): string => (addMock.mock.calls.at(-1)?.[1] as { token: string }).token;

beforeEach(() => addMock.mockClear());

describe('E-posta doğrulama', () => {
    it('kayıt sırasında token düz metin olarak e-postaya gider, veritabanına özeti yazılır', async () => {
        const email = `kayit-${crypto.randomUUID()}@ornek.com`;
        const res = await request(app).post('/api/auth/register').send({ email, password: PASSWORD });
        expect(res.status).toBe(201);

        const token = lastMailToken();
        const stored = await prisma.user.findUnique({ where: { email } });
        expect(token).toMatch(/^[a-f0-9]{64}$/);
        expect(stored?.emailVerificationToken).toBe(sha256(token));
        expect(stored?.emailVerificationToken).not.toBe(token);
        expect(stored?.emailVerificationExpires!.getTime()).toBeGreaterThan(Date.now());
        expect(res.body.data).not.toHaveProperty('emailVerificationExpires');
    });

    it('geçerli token ile e-posta doğrulanır ve token tek kullanımlıktır', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        const user = await createUser({
            emailVerificationToken: sha256(token),
            emailVerificationExpires: new Date(Date.now() + 60_000),
        });

        const ok = await request(app).post('/api/auth/verify-email').send({ token });
        expect(ok.status).toBe(200);
        const stored = await prisma.user.findUnique({ where: { id: user.id } });
        expect(stored?.isEmailVerified).toBe(true);
        expect(stored?.emailVerificationToken).toBeNull();

        const reuse = await request(app).post('/api/auth/verify-email').send({ token });
        expect(reuse.status).toBe(400);
        expect(reuse.body.error).toHaveProperty('code', 'INVALID_TOKEN');
    });

    it('süresi dolmuş, bilinmeyen ve biçimi bozuk token reddedilir', async () => {
        const expired = crypto.randomBytes(32).toString('hex');
        await createUser({
            emailVerificationToken: sha256(expired),
            emailVerificationExpires: new Date(Date.now() - 1000),
        });

        const r1 = await request(app).post('/api/auth/verify-email').send({ token: expired });
        expect(r1.status).toBe(400);
        expect(r1.body.error.code).toBe('INVALID_TOKEN');

        const r2 = await request(app).post('/api/auth/verify-email').send({ token: crypto.randomBytes(32).toString('hex') });
        expect(r2.status).toBe(400);
        expect(r2.body.error.code).toBe('INVALID_TOKEN');

        const r3 = await request(app).post('/api/auth/verify-email').send({ token: 'abc' });
        expect(r3.status).toBe(400);
        expect(r3.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('yeniden gönderme: doğrulanmamış hesaba yeni token gider, eski token geçersiz olur', async () => {
        const oldToken = crypto.randomBytes(32).toString('hex');
        const user = await createUser({
            emailVerificationToken: sha256(oldToken),
            emailVerificationExpires: new Date(Date.now() + 60_000),
        });

        const res = await request(app).post('/api/auth/resend-verification').send({ email: user.email });
        expect(res.status).toBe(202);
        expect(addMock).toHaveBeenCalledTimes(1);
        expect(lastMailToken()).not.toBe(oldToken);

        const withOld = await request(app).post('/api/auth/verify-email').send({ token: oldToken });
        expect(withOld.status).toBe(400);
        const withNew = await request(app).post('/api/auth/verify-email').send({ token: lastMailToken() });
        expect(withNew.status).toBe(200);
    });

    it('yeniden gönderme: hesap yoksa veya zaten doğrulanmışsa e-posta gitmez ama yanıt aynıdır', async () => {
        const verified = await createUser({ isEmailVerified: true });

        const unknown = await request(app).post('/api/auth/resend-verification').send({ email: 'yok@ornek.com' });
        const known = await request(app).post('/api/auth/resend-verification').send({ email: verified.email });

        expect(unknown.status).toBe(202);
        expect(known.status).toBe(202);
        expect(unknown.body.data).toEqual(known.body.data);
        expect(addMock).not.toHaveBeenCalled();
    });
});

describe('Giriş için e-posta doğrulaması (REQUIRE_EMAIL_VERIFICATION)', () => {
    const mutableEnv = env as unknown as { requireEmailVerification: boolean };
    beforeEach(() => { mutableEnv.requireEmailVerification = true; });
    afterEach(() => { mutableEnv.requireEmailVerification = false; });

    it('açıkken doğrulanmamış kullanıcı giriş yapamaz, doğrulanmış yapabilir', async () => {
        const unverified = await createUser();
        const verified = await createUser({ isEmailVerified: true });

        const r1 = await request(app).post('/api/auth/login').send({ email: unverified.email, password: PASSWORD });
        expect(r1.status).toBe(403);
        expect(r1.body.error.code).toBe('EMAIL_NOT_VERIFIED');

        const r2 = await request(app).post('/api/auth/login').send({ email: verified.email, password: PASSWORD });
        expect(r2.status).toBe(200);
    });
});

describe('Şifre sıfırlama', () => {
    it('şifremi unuttum: token e-postaya gider, veritabanına özet ve 1 saatlik süre yazılır', async () => {
        const user = await createUser();
        const res = await request(app).post('/api/auth/forgot-password').send({ email: user.email });
        expect(res.status).toBe(202);

        const [, job] = addMock.mock.calls.at(-1)!;
        expect(job).toMatchObject({ type: 'reset-password', to: user.email });

        const token = lastMailToken();
        const stored = await prisma.user.findUnique({ where: { id: user.id } });
        expect(stored?.passwordResetToken).toBe(sha256(token));
        const ttl = stored!.passwordResetExpires!.getTime() - Date.now();
        expect(ttl).toBeGreaterThan(55 * 60 * 1000);
        expect(ttl).toBeLessThanOrEqual(60 * 60 * 1000);
    });

    it('hesap yoksa e-posta gitmez ama yanıt var olan hesapla aynıdır', async () => {
        const user = await createUser();
        const known = await request(app).post('/api/auth/forgot-password').send({ email: user.email });
        addMock.mockClear();
        const unknown = await request(app).post('/api/auth/forgot-password').send({ email: 'yok@ornek.com' });

        expect(unknown.status).toBe(known.status);
        expect(unknown.body.data).toEqual(known.body.data);
        expect(addMock).not.toHaveBeenCalled();
    });

    it('geçerli token ile şifre değişir, eski şifre geçersiz olur, oturumlar kapanır, token tek kullanımlıktır', async () => {
        const user = await createUser({ refreshToken: 'acik-oturum' });
        await request(app).post('/api/auth/forgot-password').send({ email: user.email });
        const token = lastMailToken();

        const res = await request(app).post('/api/auth/reset-password').send({ token, password: NEW_PASSWORD });
        expect(res.status).toBe(200);

        const stored = await prisma.user.findUnique({ where: { id: user.id } });
        expect(stored?.refreshToken).toBeNull();
        expect(stored?.passwordResetToken).toBeNull();
        expect(stored?.passwordResetExpires).toBeNull();

        const withOld = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
        expect(withOld.status).toBe(401);
        const withNew = await request(app).post('/api/auth/login').send({ email: user.email, password: NEW_PASSWORD });
        expect(withNew.status).toBe(200);

        const reuse = await request(app).post('/api/auth/reset-password').send({ token, password: 'BaskaSifre789!' });
        expect(reuse.status).toBe(400);
        expect(reuse.body.error.code).toBe('INVALID_TOKEN');
    });

    it('süresi dolmuş token ve zayıf şifre reddedilir', async () => {
        const token = crypto.randomBytes(32).toString('hex');
        const user = await createUser({
            passwordResetToken: sha256(token),
            passwordResetExpires: new Date(Date.now() - 1000),
        });

        const expired = await request(app).post('/api/auth/reset-password').send({ token, password: NEW_PASSWORD });
        expect(expired.status).toBe(400);
        expect(expired.body.error.code).toBe('INVALID_TOKEN');

        await prisma.user.update({ where: { id: user.id }, data: { passwordResetExpires: new Date(Date.now() + 60_000) } });
        const weak = await request(app).post('/api/auth/reset-password').send({ token, password: 'zayif' });
        expect(weak.status).toBe(400);
        expect(weak.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('pasif hesap için sıfırlama e-postası gitmez', async () => {
        const user = await createUser({ isActive: false });
        const res = await request(app).post('/api/auth/forgot-password').send({ email: user.email });
        expect(res.status).toBe(202);
        expect(addMock).not.toHaveBeenCalled();
    });
});

describe('Rate limit', () => {
    it('şifremi unuttum 5 istekten sonra 429 döner', async () => {
        let last = 0;
        for (let i = 0; i < 6; i++) {
            last = (await request(app).post('/api/auth/forgot-password').send({ email: 'x@ornek.com' })).status;
        }
        expect(last).toBe(429);
    });
});
