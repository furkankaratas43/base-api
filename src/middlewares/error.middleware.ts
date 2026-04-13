import { Request, Response, NextFunction } from 'express'
import { ApiError } from '@/utils/response/ApiError'
import { responder } from '@/utils/response/responder'
import { Errors } from '@/utils/response/errors'
import { logger } from '@/utils/logger/winston'

export function errorHandler(
    err: unknown,
    req: Request,
    res: Response,
    _next: NextFunction
): void {
    // Beklenen hata — 4xx
    if (err instanceof ApiError) {
        const isServerError = err.statusCode >= 500

        // 4xx → warn, 5xx → error
        logger[isServerError ? 'error' : 'warn']({
            message: err.message,
            requestId: req.id,
            code: err.code,
            statusCode: err.statusCode,
            path: req.path,
            method: req.method,
            details: err.details,
            ...(isServerError && { stack: err.stack }),
        })

        responder.fail(res, err, req)
        return
    }

    // Beklenmeyen hata — 500
    logger.error({
        message: 'Unhandled exception',
        requestId: req.id,
        path: req.path,
        method: req.method,
        error: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
    })

    responder.fail(res, Errors.internal(), req)
}