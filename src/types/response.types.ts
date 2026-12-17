import { Request, Response, NextFunction } from 'express'

export interface ApiSuccessResponse<T = unknown> {
    success: true
    requestId: string
    timestamp: string
    version: string
    data: T
    meta?: ResponseMeta
    pagination?: Pagination
}

export interface ApiErrorResponse {
    success: false
    requestId: string
    timestamp: string
    version: string
    error: {
        code: ErrorCode
        message: string
        details: ErrorDetail[]
    }
}

export type ApiResponse<T = unknown> = ApiSuccessResponse<T> | ApiErrorResponse

export interface ResponseMeta {
    total: number
    [key: string]: unknown
}

export interface Pagination {
    page: number
    limit: number
    hasNext: boolean
    hasPrev: boolean
}

export interface ErrorDetail {
    field?: string
    message: string
}

export interface SendOptions<T = unknown> {
    data: T
    statusCode?: number
    meta?: ResponseMeta
    pagination?: Pagination
}

export type ErrorCode =
    | 'VALIDATION_ERROR'
    | 'MISSING_FIELD'
    | 'INVALID_CREDENTIALS'
    | 'TOKEN_EXPIRED'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'ACCOUNT_DISABLED'
    | 'EMAIL_NOT_VERIFIED'
    | 'INVALID_TOKEN'
    | 'NOT_FOUND'
    | 'GONE'
    | 'CONFLICT'
    | 'METHOD_NOT_ALLOWED'
    | 'PAYLOAD_TOO_LARGE'
    | 'UNSUPPORTED_MEDIA_TYPE'
    | 'BUSINESS_RULE_VIOLATION'
    | 'RATE_LIMIT_EXCEEDED'
    | 'INTERNAL_ERROR'
    | 'NOT_IMPLEMENTED'
    | 'SERVICE_UNAVAILABLE'
    | 'GATEWAY_ERROR'

export type ExpressMiddleware = (
    req: Request,
    res: Response,
    next: NextFunction
) => void | Promise<void>