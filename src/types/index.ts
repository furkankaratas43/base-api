import { Request } from 'express';

// 1. Token'dan çözülecek (decode edilecek) verinin yapısı
export interface IJwtPayload {
    id: string;
    role: string;
    email: string;
}

// 2. Standart Express Request'ini genişletiyoruz
// Artık AuthRequest kullandığımız her yerde TypeScript req.user'ı tanıyacak
export interface AuthRequest extends Request {
    user?: IJwtPayload;
}