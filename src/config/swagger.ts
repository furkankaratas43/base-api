import {OpenAPIRegistry, OpenApiGeneratorV3} from '@asteasolutions/zod-to-openapi';
import config from '@/config/env';
import { emailOnlySchema, loginSchema, resetPasswordSchema, verifyEmailSchema, registerSchema } from '@/modules/auth/auth.schemas'; // Zod şemalarını buraya ekleyeceğiz


const registry = new OpenAPIRegistry();

// 1. Şemaları Swagger'a Tanıt (Örnek: Auth şeması)
// registerSchema.shape.body dersek sadece body kısmını alır
registry.register('UserRegistration', registerSchema.shape.body);

// 2. Güvenlik Tanımı (JWT)
registry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'Bearer',
    bearerFormat: 'JWT',
});

// 3. Rotaları Tanıt (Örnek: Register Rotası)
registry.registerPath({
    tags: ['Authentication'],
    method: 'post',
    path: '/api/auth/register',
    summary: 'Yeni kullanıcı kaydı oluşturur',
    request: {
        body: {
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UserRegistration' } } },
        },
    },
    responses: {
        201: {
            description: "Kullanıcı oluşturuldu",
            content: {
                "application/json": {
                    schema: registerSchema.shape.body,
                    example: {
                        "success": true,
                        "requestId": "1ea07012-b564-...",
                        "timestamp": "2026-04-17T17:42:11.941Z",
                        "version": "v1",
                        "data": {
                            "id": "019d9c89-3874-...",
                            "email": "user@example.com",
                            "firstName": "User",
                            "lastName": "Lastname",
                            "avatarUrl": null,
                            "bio": null,
                            "phoneNumber": null,
                            "passwordResetToken": null,
                            "passwordResetExpires": null,
                            "isEmailVerified": false,
                            "isActive": true,
                            "lastLoginAt": null,
                            "language": "tr",
                            "timezone": "Europe/Istanbul",
                            "role": "USER"
                        }
                    }
                },
            },
        },
        400: { description: 'Geçersiz veri' },
    },
});

registry.registerPath({
    tags: ['Health'],
    method: 'get',
    path: '/api/health/live',
    summary: 'Süreç ayakta mı (bağımlılıklara bakmaz)',
    responses: { 200: { description: 'Süreç çalışıyor' } },
});

registry.registerPath({
    tags: ['Health'],
    method: 'get',
    path: '/api/health',
    summary: 'Veritabanı ve Redis dahil sistem sağlığı',
    responses: {
        200: { description: 'Tüm bağımlılıklar çalışıyor' },
        503: { description: 'En az bir bağımlılık yanıt vermiyor (status: degraded)' },
    },
});

// E-posta doğrulama ve şifre sıfırlama uçları
const jsonBody = (schema: any) => ({ content: { 'application/json': { schema } } });

registry.registerPath({
    tags: ['Authentication'],
    method: 'post',
    path: '/api/auth/login',
    summary: 'Giriş yapar; refresh token httpOnly cookie olarak set edilir',
    request: { body: jsonBody(loginSchema.shape.body) },
    responses: {
        200: { description: 'Access token ve kullanıcı bilgisi döner' },
        401: { description: 'E-posta veya şifre hatalı' },
        403: { description: 'Hesap pasif veya e-posta doğrulanmamış' },
        429: { description: 'Çok fazla başarısız deneme' },
    },
});

registry.registerPath({
    tags: ['Authentication'],
    method: 'post',
    path: '/api/auth/verify-email',
    summary: 'E-postadaki token ile e-posta adresini doğrular',
    request: { body: jsonBody(verifyEmailSchema.shape.body) },
    responses: {
        200: { description: 'E-posta doğrulandı' },
        400: { description: 'Token geçersiz, kullanılmış veya süresi dolmuş' },
    },
});

registry.registerPath({
    tags: ['Authentication'],
    method: 'post',
    path: '/api/auth/resend-verification',
    summary: 'Doğrulama e-postasını yeniden gönderir (hesap olup olmadığını belli etmez)',
    request: { body: jsonBody(emailOnlySchema.shape.body) },
    responses: { 202: { description: 'İstek alındı' } },
});

registry.registerPath({
    tags: ['Authentication'],
    method: 'post',
    path: '/api/auth/forgot-password',
    summary: 'Şifre sıfırlama bağlantısı gönderir (hesap olup olmadığını belli etmez)',
    request: { body: jsonBody(emailOnlySchema.shape.body) },
    responses: { 202: { description: 'İstek alındı' } },
});

registry.registerPath({
    tags: ['Authentication'],
    method: 'post',
    path: '/api/auth/reset-password',
    summary: 'Token ile yeni şifre belirler; açık oturumlar sonlandırılır',
    request: { body: jsonBody(resetPasswordSchema.shape.body) },
    responses: {
        200: { description: 'Şifre güncellendi' },
        400: { description: 'Token geçersiz/süresi dolmuş veya şifre kurallara uymuyor' },
    },
});

export const getOpenApiDocumentation = () => {
    const generator = new OpenApiGeneratorV3(registry.definitions);
    return generator.generateDocument({
        openapi: '3.0.0',
        info: {
            title: 'Base API Documentation',
            version: '1.0.0',
            description: 'Senior seviye Node.js & TypeScript Boilerplate Dokümantasyonu',
        },
        servers: [{ url: config.publicUrl }],
    });
};