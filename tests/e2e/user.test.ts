import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '@/app';
import { prisma } from '@/utils/prisma';
import jwt, {SignOptions} from 'jsonwebtoken';
import env from "@/config/env";

describe('Kullanıcı (User) API Testleri', () => {

    let genericToken = '';
    let testKullaniciId: string;

    beforeEach(async () => {
        const user = await prisma.user.create({
            data: { email: 'profil@ornek.com', password: 'hashlenmis_sifre', role: 'EDITOR' }
        });

        testKullaniciId = user.id;

        genericToken = jwt.sign(
            { id: user.id, role: user.role, email: user.email },
            env.jwtAccessSecret,
            { expiresIn: env.jwtAccessExpiresIn as SignOptions['expiresIn'] }
        );
    });

    afterEach(async () => {
        await prisma.user.delete({
            where: { id: testKullaniciId },
        });
    });

    describe('GET /api/users/profile', () => {

        it('Geçerli bir Token ile profile erişilebilmeli (200 Dönmeli)', async () => {
            const response = await request(app)
                .get('/api/users/profile')
                .set('Authorization', `Bearer ${genericToken}`); // HTTP Header'a token ekliyoruz

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('success', true);
            expect(response.body.data.id).toBe(testKullaniciId);
        });

        it('Token gönderilmezse profile erişim engellenmeli (401 Dönmeli)', async () => {
            const response = await request(app)
                .get('/api/users/profile');

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('success', false);
            expect(response.body.error).toHaveProperty('code', 'UNAUTHORIZED');
        });

        it('Geçersiz veya bozuk bir Token ile erişim engellenmeli (403 Dönmeli)', async () => {
            const response = await request(app)
                .get('/api/users/profil')
                .set('Authorization', 'Bearer sahte_ve_bozuk_bir_token_123');

            expect(response.status).toBe(403);
            expect(response.body).toHaveProperty('success', false);
            expect(response.body.error).toHaveProperty('code', 'FORBIDDEN');
        });
    });
});