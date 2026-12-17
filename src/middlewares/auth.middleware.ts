import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest, IJwtPayload } from '@/types';
import env from "@/config/env";
import {logger} from "@/utils/logger/winston";
import {Errors} from "@/utils/response/errors";

export const verifyToken = (req: AuthRequest, res: Response, next: NextFunction): void => {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        logger.error({
            message: 'Authorization',
            requestId: req.id,
            path: req.path,
            method: req.method,
        });
        throw Errors.unauthorized();
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, env.jwtAccessSecret, { algorithms: ['HS256'] }) as IJwtPayload;

        req.user = decoded;

        next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw Errors.tokenExpired();
        }
        logger.error({
            message: 'Invalid token',
            requestId: req.id,
            path: req.path,
            method: req.method,
            error: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
        });
        throw Errors.forbidden();
    }
};