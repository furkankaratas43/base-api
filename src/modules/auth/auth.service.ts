import {prisma} from "@/utils/prisma";
import argon2 from "argon2";
import env from "@/config/env";
import jwt, {SignOptions} from "jsonwebtoken";
import {Errors} from "@/utils/response/errors";


export const authService = {
    async registerUser(email: string, password: string) {
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            throw Errors.conflict('email')
        }

        const hashedPassword = await argon2.hash(password);
        const newUser = await prisma.user.create({
            data: { email, password: hashedPassword, role: 'USER' }
        });

        const { password: _, refreshToken: __, ...userWithoutPassword } = newUser;
        return userWithoutPassword;
    },

    async loginUser(email: string, password: string) {
        const loginUser = await prisma.user.findUnique({ where: { email } });
        if (!loginUser || !(await argon2.verify(loginUser.password, password))) {
            throw Errors.invalidCredentials();
        }

        const payload = { id: loginUser.id, role: loginUser.role, email: loginUser.email };

        // Token üretimi
        const accessToken = jwt.sign(payload, env.jwtAccessSecret, {
            expiresIn: env.jwtAccessExpiresIn as SignOptions['expiresIn']
        });
        const refreshToken = jwt.sign(payload, env.jwtRefreshSecret, {
            expiresIn: env.jwtRefreshExpiresIn as SignOptions['expiresIn']
        });

        // Refresh token'ı DB'ye kaydet
        await prisma.user.update({
            where: { id: loginUser.id },
            data: { refreshToken }
        });

        const { password: _, refreshToken: __, ...user } = loginUser;

        return { accessToken, refreshToken, user };
    },

    async refreshUserToken(refreshToken: string) {
        const user = await prisma.user.findFirst({ where: { refreshToken } });
        if (!user) throw Errors.tokenExpired();

        // Token doğrulama (Eğer hata verirse try-catch'e düşer)
        jwt.verify(refreshToken, env.jwtRefreshSecret);

        const payload = { id: user.id, role: user.role, email: user.email };
        const newAccessToken = jwt.sign(payload, env.jwtAccessSecret, {
            expiresIn: env.jwtAccessExpiresIn as SignOptions['expiresIn']
        });

        return newAccessToken;
    },

    // ÇIKIŞ YAPMA MANTIĞI
    async logoutUser(refreshToken: string) {
        const user = await prisma.user.findFirst({ where: { refreshToken } });
        if (user) {
            await prisma.user.update({
                where: { id: user.id },
                data: { refreshToken: null }
            });
        }
    }
}