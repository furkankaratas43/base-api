import { Request, Response } from 'express'
import { SendOptions, ApiErrorResponse } from '@/types/response.types'
import { ApiError } from '@/utils/response/ApiError'
import env from "@/config/env";

const VERSION = env.apiVersion ?? 'v1'

function buildBase(req: Request) {
    return {
        requestId: req.id,
        timestamp: new Date().toISOString(),
        version: VERSION,
    }
}

export const responder = {
    // Başarılı yanıt
    send<T>(res: Response, options: SendOptions<T>, req: Request): void {
        const { data, statusCode = 200, meta, pagination } = options

        res.status(statusCode).json({
            success: true,
            ...buildBase(req),
            data,
            ...(meta && { meta }),
            ...(pagination && { pagination }),
        })
    },

    // Hata yanıtı — ApiError'dan
    fail(res: Response, error: ApiError, req: Request): void {
        const body: ApiErrorResponse = {
            success: false,
            ...buildBase(req),
            error: {
                code: error.code,
                message: error.message,
                details: error.details,
            },
        }

        if (error.statusCode === 429) {
            res.setHeader('Retry-After', '30')
        }

        res.status(error.statusCode).json(body)
    },

    // Body olmayan başarı (204)
    noContent(res: Response): void {
        res.status(204).send()
    },

    // 201 Created — Location header ile
    created<T>(res: Response, data: T, location: string, req: Request): void {
        res.setHeader('Location', location)
        this.send(res, { data, statusCode: 201 }, req)
    },

    // 202 Accepted — async işlemler için
    accepted<T>(res: Response, data: T, req: Request): void {
        this.send(res, { data, statusCode: 202 }, req)
    },
}