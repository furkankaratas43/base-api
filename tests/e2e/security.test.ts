import { describe, it, expect } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import app from '@/app';
import env from '@/config/env';
import { prisma } from '@/utils/prisma';

const PASSWORD = 'DogruSifre123!';

async function createUser(overrides: Record<string, unknown> = {}) {
    return prisma.user.create({
        data: {
            email: `u${crypto.randomUUID()}@ornek.com`,
            password: await argon2.hash(PASSWORD),
            ...overrides,
        },
    });
}

const login = (email: string) =>
    request(app).post('/api/auth/login').send({ email, password: PASSWORD });

const jwtCookie = (res: request.Response): string =>
    ((res.headers['set-cookie'] as unknown as string[]) ?? []).find((c) => c.startsWith('jwt=')) ?? '';

const tokenFromCookie = (cookie: string) => cookie.split(';')[0].replace('jwt=', '');

const accessTokenFor = (user: { id: string; role: string; email: string }) =>
    jwt.sign({ id: user.id, role: user.role, email: user.email }, env.jwtAccessSecret, { expiresIn: '5m' });

describe('Refresh token güvenliği', () => {
    it('refresh token response body içinde dönmemeli, httpOnly cookie olmalı', async () => {
        const user = await createUser();
        const res = await login(user.email);

        expect(res.status).toBe(200);
        expect(res.body.data).not.toHaveProperty('refreshToken');
        expect(jwtCookie(res)).toMatch(/HttpOnly/i);
    });

    it('refresh token veritabanında düz metin değil, hash olarak saklanmalı', async () => {
        const user = await createUser();
        const res = await login(user.email);
        const token = tokenFromCookie(jwtCookie(res));

        const stored = await prisma.user.findUnique({ where: { id: user.id } });
        expect(stored?.refreshToken).not.toBeNull();
        expect(stored?.refreshToken).not.toBe(token);
        expect(stored?.refreshToken).toBe(crypto.createHash('sha256').update(token).digest('hex'));
    });

    it('refresh sonrası eski token geçersiz olmalı (rotasyon)', async () => {
        const user = await createUser();
        const loginRes = await login(user.email);
        const oldCookie = jwtCookie(loginRes);

        const first = await request(app).get('/api/auth/refresh').set('Cookie', oldCookie);
        expect(first.status).toBe(200);
        expect(first.body.data).toHaveProperty('accessToken');
        const newCookie = jwtCookie(first);
        expect(tokenFromCookie(newCookie)).not.toBe(tokenFromCookie(oldCookie));

        const reuse = await request(app).get('/api/auth/refresh').set('Cookie', oldCookie);
        expect(reuse.status).toBe(401);

        const second = await request(app).get('/api/auth/refresh').set('Cookie', newCookie);
        expect(second.status).toBe(200);
    });

    it('logout sonrası refresh token kullanılamamalı', async () => {
        const user = await createUser();
        const cookie = jwtCookie(await login(user.email));

        const out = await request(app).post('/api/auth/logout').set('Cookie', cookie);
        expect(out.status).toBe(204);

        const res = await request(app).get('/api/auth/refresh').set('Cookie', cookie);
        expect(res.status).toBe(401);
    });
});

describe('Pasif hesap', () => {
    it('pasif kullanıcı giriş yapamamalı (403 ACCOUNT_DISABLED)', async () => {
        const user = await createUser({ isActive: false });
        const res = await login(user.email);

        expect(res.status).toBe(403);
        expect(res.body.error).toHaveProperty('code', 'ACCOUNT_DISABLED');
        expect(jwtCookie(res)).toBe('');
    });

    it('hesap pasife alınınca token yenilenememeli', async () => {
        const user = await createUser();
        const cookie = jwtCookie(await login(user.email));
        await prisma.user.update({ where: { id: user.id }, data: { isActive: false } });

        const res = await request(app).get('/api/auth/refresh').set('Cookie', cookie);
        expect(res.status).toBe(403);
    });
});

describe('Rol bazlı erişim ve kullanıcı güncelleme', () => {
    it('USER rolü kullanıcı listesine erişememeli (403)', async () => {
        const user = await createUser({ role: 'USER' });
        const res = await request(app)
            .get('/api/users')
            .set('Authorization', `Bearer ${accessTokenFor(user)}`);

        expect(res.status).toBe(403);
    });

    it('EDITOR rolü kullanıcı güncelleyememeli (403)', async () => {
        const editor = await createUser({ role: 'EDITOR' });
        const target = await createUser();
        const res = await request(app)
            .put(`/api/users/${target.id}`)
            .set('Authorization', `Bearer ${accessTokenFor(editor)}`)
            .send({ role: 'ADMIN' });

        expect(res.status).toBe(403);
    });

    it('ADMIN şemada olmayan alanları değiştirememeli ve hassas alanlar dönmemeli', async () => {
        const admin = await createUser({ role: 'ADMIN' });
        const target = await createUser({ emailVerificationToken: 'gizli-token' });

        const res = await request(app)
            .put(`/api/users/${target.id}`)
            .set('Authorization', `Bearer ${accessTokenFor(admin)}`)
            .send({ role: 'EDITOR', isEmailVerified: true, refreshToken: 'x', passwordResetToken: 'y' });

        expect(res.status).toBe(200);
        expect(res.body.data.role).toBe('EDITOR');
        expect(res.body.data).not.toHaveProperty('emailVerificationToken');
        expect(res.body.data).not.toHaveProperty('passwordResetToken');

        const stored = await prisma.user.findUnique({ where: { id: target.id } });
        expect(stored?.isEmailVerified).toBe(false);
        expect(stored?.refreshToken).toBeNull();
        expect(stored?.passwordResetToken).toBeNull();
    });

    it('şifre güncellemesi kayıt ile aynı kuralları uygulamalı ve açık oturumu kapatmalı', async () => {
        const admin = await createUser({ role: 'ADMIN' });
        const target = await createUser();
        await login(target.email);
        const auth = { Authorization: `Bearer ${accessTokenFor(admin)}` };

        const weak = await request(app).put(`/api/users/${target.id}`).set(auth).send({ password: 'zayif' });
        expect(weak.status).toBe(400);

        const ok = await request(app).put(`/api/users/${target.id}`).set(auth).send({ password: 'YeniSifre456!' });
        expect(ok.status).toBe(200);
        expect((await prisma.user.findUnique({ where: { id: target.id } }))?.refreshToken).toBeNull();
    });

    it('geçersiz ID ve boş gövde 400 dönmeli', async () => {
        const admin = await createUser({ role: 'ADMIN' });
        const auth = { Authorization: `Bearer ${accessTokenFor(admin)}` };

        const badId = await request(app).delete('/api/users/abc').set(auth);
        expect(badId.status).toBe(400);

        const empty = await request(app).put(`/api/users/${admin.id}`).set(auth).send({});
        expect(empty.status).toBe(400);
    });
});

describe('Login rate limit', () => {
    it('başarısız girişler 5. denemeden sonra 429 dönmeli', async () => {
        const user = await createUser();
        let last = 0;
        for (let i = 0; i < 6; i++) {
            last = (await request(app).post('/api/auth/login').send({ email: user.email, password: 'Yanlis123!' })).status;
        }
        expect(last).toBe(429);
    });
});
