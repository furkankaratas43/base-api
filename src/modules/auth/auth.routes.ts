import express from 'express'
import {authLimiter} from "@/middlewares/rateLimit.middleware";
import {validate} from "@/middlewares/validate.middleware";
import {loginSchema, registerSchema} from "@/modules/auth/auth.schemas";
import {authController} from "@/modules/auth/auth.controller";
const router = express.Router();

router.post('/login', validate(loginSchema), authLimiter, authController.login)

// POST /api/auth/register
router.post('/register', validate(registerSchema), authLimiter, authController.register)

// POST /api/auth/refresh
router.get('/refresh', authController.refresh)

// POST /api/auth/refresh
router.post('/logout', authController.logout)

export default router;