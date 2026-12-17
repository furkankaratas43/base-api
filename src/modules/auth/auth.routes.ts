import express from 'express'
import {authLimiter, loginLimiter, createEmailLimiter, createTokenLimiter} from "@/middlewares/rateLimit.middleware";
import {validate} from "@/middlewares/validate.middleware";
import {emailOnlySchema, loginSchema, registerSchema, resetPasswordSchema, verifyEmailSchema} from "@/modules/auth/auth.schemas";
import {authController} from "@/modules/auth/auth.controller";
const router = express.Router();

// Limiter, validasyondan önce gelir: geçersiz istekler de sayılır
router.post('/login', loginLimiter, validate(loginSchema), authController.login)

// POST /api/auth/register
router.post('/register', authLimiter, validate(registerSchema), authController.register)

// GET /api/auth/refresh
router.get('/refresh', authController.refresh)

// POST /api/auth/logout
router.post('/logout', authController.logout)

// E-posta doğrulama (frontend'deki /verify-email sayfası token'ı bu uca POST eder)
router.post('/verify-email', createTokenLimiter(), validate(verifyEmailSchema), authController.verifyEmail)
router.post('/resend-verification', createEmailLimiter(), validate(emailOnlySchema), authController.resendVerification)

// Şifre sıfırlama (frontend'deki /reset-password sayfası token ve yeni şifreyi bu uca POST eder)
router.post('/forgot-password', createEmailLimiter(), validate(emailOnlySchema), authController.forgotPassword)
router.post('/reset-password', createTokenLimiter(), validate(resetPasswordSchema), authController.resetPassword)

export default router;