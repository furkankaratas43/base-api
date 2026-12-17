import rateLimit, { RateLimitExceededEventHandler } from 'express-rate-limit'
import {responder} from "@/utils/response/responder";
import {Errors} from "@/utils/response/errors";

// Tüm limiterlar için ortak handler factory
function buildHandler(retryAfterSeconds: number): RateLimitExceededEventHandler {
    return (req, res) => {
        responder.fail(res, Errors.rateLimitExceeded(retryAfterSeconds), req)
    }
}

// 1. Genel limiter — tüm API
export const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: buildHandler(15 * 60),
})

// 2a. Login limiter — yalnızca BAŞARISIZ denemeler sayılır (brute-force koruması)
export const loginLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: buildHandler(60 * 60),
})

// 2b. Auth limiter — register (toplu hesap açmayı sınırlar)
export const authLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: buildHandler(60 * 60),
})