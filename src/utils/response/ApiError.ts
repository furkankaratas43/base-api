import { ErrorCode, ErrorDetail } from '@/types/response.types'

export class ApiError extends Error {
    public readonly statusCode: number
    public readonly code: ErrorCode
    public readonly details: ErrorDetail[]

    constructor(
        statusCode: number,
        code: ErrorCode,
        message: string,
        details: ErrorDetail[] = []
    ) {
        super(message)
        this.name = 'ApiError'
        this.statusCode = statusCode
        this.code = code
        this.details = details

        // instanceof çalışsın diye
        Object.setPrototypeOf(this, ApiError.prototype)
    }
}