import {Request, Response, NextFunction} from "express";
import {authService} from "@/modules/auth/auth.service";
import {responder} from "@/utils/response/responder";
import env from "@/config/env";
import {Errors} from "@/utils/response/errors";
import {ApiError} from "@/utils/response/ApiError";


const REFRESH_COOKIE = 'jwt';

const refreshCookieOptions = {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'strict',
    path: `${env.apiPrefix}/auth`, // cookie yalnızca auth uçlarına gönderilir
} as const;

const setRefreshCookie = (res: Response, token: string) =>
    res.cookie(REFRESH_COOKIE, token, { ...refreshCookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 }); // 7 gün

const clearRefreshCookie = (res: Response) => res.clearCookie(REFRESH_COOKIE, refreshCookieOptions);

export const authController = {

    register: (async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { email, password } = req.body;
            const user = await authService.registerUser(email, password);
            responder.created(res,user,`/users/${user.id}`, req);
        } catch (error: any) {
            next(error);
        }
    }),

    login: (async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { email, password } = req.body;
            const tokens = await authService.loginUser(email, password);

            // Refresh token yalnızca httpOnly cookie'de taşınır, response body'de dönmez
            setRefreshCookie(res, tokens.refreshToken);

            responder.send(res, { data: { accessToken: tokens.accessToken, tokenType: "Bearer", user: tokens.user } }, req);
        } catch (error: any) {
            next(error);
        }
    }),

    refresh: (async (req: Request, res:Response) => {
        try {
            const refreshToken = req.cookies?.[REFRESH_COOKIE];
            if (!refreshToken) {
                responder.fail(res, Errors.unauthorized(), req);
                return;
            }
            const tokens = await authService.refreshUserToken(refreshToken);

            // Rotasyon: yeni refresh token cookie'ye yazılır
            setRefreshCookie(res, tokens.refreshToken);
            responder.send(res, { data: { accessToken: tokens.accessToken, tokenType: "Bearer" } }, req);
        } catch (error) {
            clearRefreshCookie(res);
            responder.fail(res, error instanceof ApiError ? error : Errors.tokenExpired(), req);
        }
    }),

    verifyEmail: (async (req: Request, res: Response, next: NextFunction) => {
        try {
            await authService.verifyEmail(req.body.token);
            responder.send(res, { data: { message: "E-posta adresiniz doğrulandı." } }, req);
        } catch (error) {
            next(error);
        }
    }),

    // Hesabın var olup olmadığını belli etmemek için sonuç ne olursa olsun aynı yanıt döner
    resendVerification: (async (req: Request, res: Response, next: NextFunction) => {
        try {
            await authService.resendVerification(req.body.email);
            responder.accepted(res, { message: "Bu e-posta adresine ait doğrulanmamış bir hesap varsa yeni bir doğrulama bağlantısı gönderildi." }, req);
        } catch (error) {
            next(error);
        }
    }),

    forgotPassword: (async (req: Request, res: Response, next: NextFunction) => {
        try {
            await authService.forgotPassword(req.body.email);
            responder.accepted(res, { message: "Bu e-posta adresine ait bir hesap varsa şifre sıfırlama bağlantısı gönderildi." }, req);
        } catch (error) {
            next(error);
        }
    }),

    resetPassword: (async (req: Request, res: Response, next: NextFunction) => {
        try {
            await authService.resetPassword(req.body.token, req.body.password);
            responder.send(res, { data: { message: "Şifreniz güncellendi. Yeni şifrenizle giriş yapabilirsiniz." } }, req);
        } catch (error) {
            next(error);
        }
    }),

    logout: (async (req: Request, res:Response, next: NextFunction) => {
        try {
            const refreshToken = req.cookies?.[REFRESH_COOKIE];
            if (refreshToken) {
                await authService.logoutUser(refreshToken);
            }

            clearRefreshCookie(res);

            responder.noContent(res);
        } catch (error) {
            next(error);
        }
    })



}