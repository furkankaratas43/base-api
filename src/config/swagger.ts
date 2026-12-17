import {OpenAPIRegistry, OpenApiGeneratorV3} from '@asteasolutions/zod-to-openapi';
import config from '@/config/env';
import { registerSchema } from '@/modules/auth/auth.schemas'; // Zod şemalarını buraya ekleyeceğiz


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