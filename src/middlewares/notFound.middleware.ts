import { Request, Response } from 'express'
import { Errors } from '@/utils/response/errors'
import { responder } from '@/utils/response/responder'

export function notFound(req: Request, res: Response): void {
    responder.fail(res, Errors.notFound('Endpoint'), req)
}