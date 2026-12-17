import { z } from 'zod';
import {extendZodWithOpenApi} from "@asteasolutions/zod-to-openapi";

extendZodWithOpenApi(z);

// Kayıt ve kullanıcı güncelleme aynı şifre kurallarını kullanır
export const passwordSchema = z.string({ error: "Şifre zorunludur." })
    .min(8, "Şifre en az 8 karakter olmalıdır.")
    .max(32, "Şifre en fazla 32 karakter olabilir.")
    .regex(/[A-Z]/, { message: "Şifre en az bir büyük harf içermelidir." })
    .regex(/[a-z]/, { message: "Şifre en az bir küçük harf içermelidir." })
    .regex(/[0-9]/, { message: "Şifre en az bir rakam içermelidir." })
    .regex(/[^a-zA-Z0-9]/, { message: "Şifre en az bir özel karakter (örn: !@#$%^&*) içermelidir." });

export const registerSchema = z.object({
    body: z.object({
        email: z.email({ error: "Geçerli bir e-posta adresi giriniz."}),

        password: passwordSchema
    })
});

export const loginSchema = z.object({
    body: z.object({
        email: z.email({error: "Geçerli bir e-posta adresi giriniz."}),
        password: z.string().min(1, "Şifre alanı boş bırakılamaz.")
    })
});

// E-postayla gelen token'lar 32 baytlık rastgele değerin hex hâlidir (64 karakter)
const tokenSchema = z.string({ error: "Token zorunludur." })
    .regex(/^[a-f0-9]{64}$/, "Geçersiz token.");

export const verifyEmailSchema = z.object({
    body: z.object({
        token: tokenSchema
    })
});

export const emailOnlySchema = z.object({
    body: z.object({
        email: z.email({ error: "Geçerli bir e-posta adresi giriniz." })
    })
});

export const resetPasswordSchema = z.object({
    body: z.object({
        token: tokenSchema,
        password: passwordSchema
    })
});
