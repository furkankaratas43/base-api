import { Response, NextFunction } from 'express';
import {Errors} from "@/utils/response/errors";
import {AuthRequest} from "@/types";

// Dışarıdan izin verilen rolleri dizi olarak (Örn: ['ADMIN', 'EDITOR']) alır
export const requireRole = (allowedRoles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction): void => {

        const userRole = req.user?.role;

        // 1. Kullanıcı giriş yapmamışsa (Token yoksa)
        if (!userRole) {
            throw Errors.unauthorized()
        }

        // 2. Kullanıcının rolü, izin verilen rollerin içinde yoksa
        if (!allowedRoles.includes(userRole)) {
            throw Errors.forbidden()
        }

        // Her şey yolundaysa Controller'a geç
        next();
    };
};