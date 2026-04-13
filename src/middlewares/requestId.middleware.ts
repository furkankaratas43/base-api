import { Request, Response, NextFunction } from 'express'
import { v4 as uuid } from 'uuid'

declare global {
    namespace Express {
        interface Request {
            id: string
        }
    }
}

export function requestId(req: Request, _res: Response, next: NextFunction): void {
    req.id = (req.headers['x-request-id'] as string) ?? uuid()
    next()
}