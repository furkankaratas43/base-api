import express from 'express'
import {authLimiter, loginLimiter} from "@/middlewares/rateLimit.middleware";
import {validate} from "@/middlewares/validate.middleware";
import {loginSchema, registerSchema} from "@/modules/auth/auth.schemas";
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

export default router;