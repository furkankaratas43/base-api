import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import app from '@/app';
import { prisma } from '@/utils/prisma';
import argon2 from 'argon2';

describe('Auth API Testleri', () => {

    // --- KAYIT OL (REGISTER) TESTLERİ ---
    describe('POST /api/auth/register', () => {
        it('Geçerli verilerle yeni kullanıcı kayıt olabilmeli', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send({
                    email: 'test@ornek.com',
                    password: 'GucluBirSifre123!'
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('success', true);
            expect(response.body.data.email).toBe('test@ornek.com');
            expect(response.body.data).not.toHaveProperty('password');
        });

        it('Geçersiz şifre (Zod kuralı) 400 hatası döndürmeli', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send({ email: 'test2@ornek.com', password: '123' });

            expect(response.status).toBe(400);
            expect(response.body.error.code).toBe('VALIDATION_ERROR');
        });
    });

    // --- GİRİŞ YAP (LOGIN) TESTLERİ ---
    describe('POST /api/auth/login', () => {
        // Login testlerinden önce veritabanına örnek bir kullanıcı ekleyelim
        beforeEach(async () => {
            const hashedPassword = await argon2.hash('DogruSifre123!');
            await prisma.user.create({
                data: { email: 'login@ornek.com', password: hashedPassword }
            });
        });

        it('Doğru e-posta ve şifre ile giriş yapılabilmeli ve Token dönmeli', async () => {
            const response = await request(app)
                .post('/api/auth/login')
                .send({ email: 'login@ornek.com', password: 'DogruSifre123!' });

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('success', true);
            expect(response.body.data).toHaveProperty('accessToken'); // Token üretilmiş mi?
        });

        it('Yanlış şifre ile giriş yapılamamalı (401 Dönmeli)', async () => {
            const response = await request(app)
                .post('/api/auth/login')
                .send({ email: 'login@ornek.com', password: 'YanlisSifre123' });

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('success', false);
            expect(response.body.error).toHaveProperty('code', 'INVALID_CREDENTIALS');
        });

        it('Kayıtlı olmayan e-posta ile giriş yapılamamalı (401 Dönmeli)', async () => {
            const response = await request(app)
                .post('/api/auth/login')
                .send({ email: 'olmayan@ornek.com', password: 'DogruSifre123!' });

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('success', false);
            expect(response.body.error).toHaveProperty('code', 'INVALID_CREDENTIALS');
        });
    });
});