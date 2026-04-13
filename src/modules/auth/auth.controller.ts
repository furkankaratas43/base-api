import {Request, Response, NextFunction} from "express";
import {authService} from "@/modules/auth/auth.service";
import {responder} from "@/utils/response/responder";
import env from "@/config/env";
import {Errors} from "@/utils/response/errors";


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

            // Çerezi ayarla
            res.cookie('jwt', tokens.refreshToken, {
                httpOnly: true,
                secure: env.isProd,
                sameSite: 'strict',
                maxAge: 7 * 24 * 60 * 60 * 1000 // 7 gün
            });

            responder.send(res, { data: { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, tokenType: "Bearer", user: tokens.user } }, req);
        } catch (error: any) {
            next(error);
        }
    }),

    refresh: (async (req: Request, res:Response) => {
        try {
            const refreshToken = req.cookies?.jwt;
            if (!refreshToken) {
                responder.fail(res, Errors.unauthorized(), req);
                return;
            }
            const accessToken = await authService.refreshUserToken(refreshToken);

            responder.send(res, { data: { accessToken } }, req);
        } catch (error) {
            responder.fail(res, Errors.tokenExpired(), req);
        }
    }),

    logout: (async (req: Request, res:Response, next: NextFunction) => {
        try {
            const refreshToken = req.cookies?.jwt;
            if (refreshToken) {
                await authService.logoutUser(refreshToken);
            }

            res.clearCookie('jwt', {
                httpOnly: true,
                sameSite: 'strict',
                secure: env.isProd
            });

            responder.noContent(res);
        } catch (error) {
            next(error);
        }
    })



}