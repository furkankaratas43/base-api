import { Errors } from "@/utils/response/errors";
import rateLimit from "express-rate-limit";

// 1. Genel Limitör (Tüm API için)
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 dakika
    max: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: Errors.rateLimitExceeded(15 * 60 * 1000)
});

// 2. Hassas Rota Limitörü (Login/Register için)
const authLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 Saat
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: Errors.rateLimitExceeded(60 * 60 * 1000)
});

export { generalLimiter, authLimiter };