import {prisma} from "@/utils/prisma";
import argon2 from "argon2";
import env from "@/config/env";
import jwt, {SignOptions} from "jsonwebtoken";
import {Errors} from "@/utils/response/errors";
import crypto from 'crypto';
import {emailQueue} from "@/utils/queues/emailQueue";
import formatDate from "@/utils/date";

const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

function issueTokens(user: { id: string; role: string; email: string }) {
    const payload = { id: user.id, role: user.role, email: user.email };
    const accessToken = jwt.sign(payload, env.jwtAccessSecret, {
        algorithm: 'HS256',
        expiresIn: env.jwtAccessExpiresIn as SignOptions['expiresIn']
    });
    // jwtid: aynı saniyede üretilen iki refresh token'ın birbirinin aynısı olmasını engeller
    const refreshToken = jwt.sign(payload, env.jwtRefreshSecret, {
        algorithm: 'HS256',
        expiresIn: env.jwtRefreshExpiresIn as SignOptions['expiresIn'],
        jwtid: crypto.randomUUID()
    });
    return { accessToken, refreshToken };
}


export const authService = {
    async registerUser(email: string, password: string) {
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            throw Errors.conflict('email')
        }

        const hashedPassword = await argon2.hash(password);
        const emailToken = crypto.randomBytes(32).toString('hex');
        const newUser = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                role: 'USER',
                emailVerificationToken: emailToken
            }
        });

        await emailQueue.add('SendVerificationMail', {
            type: 'verification',
            to: newUser.email,
            token: emailToken
        });
        const { password: _, refreshToken: __, emailVerificationToken: ___, passwordResetToken: ____, createdAt: _____, updatedAt: ______, ...userWithoutPassword } = newUser;
        return userWithoutPassword;
    },

    async loginUser(email: string, password: string) {
        const loginUser = await prisma.user.findUnique({ where: { email } });
        if (!loginUser || !(await argon2.verify(loginUser.password, password))) {
            throw Errors.invalidCredentials();
        }
        if (!loginUser.isActive) {
            throw Errors.accountDisabled();
        }

        const { accessToken, refreshToken } = issueTokens(loginUser);

        // Refresh token'ın düz hali değil, SHA-256 özeti saklanır (DB sızarsa token kullanılamaz)
        await prisma.user.update({
            where: { id: loginUser.id },
            data: { refreshToken: hashToken(refreshToken), lastLoginAt: formatDate({format: "YYYY-MM-DDTHH:mm:ss.SSSZ", timezone: "Europe/Istanbul"}) },
        });
        const { password: _, refreshToken: __, emailVerificationToken: ___, passwordResetToken: ____, createdAt: _____, updatedAt: ______, ...user } = loginUser;

        return { accessToken, refreshToken, user };
    },

    // Refresh token rotasyonu: her yenilemede yeni refresh token üretilir, eskisi geçersiz olur
    async refreshUserToken(refreshToken: string) {
        // İmza ve süre kontrolü (hata verirse controller 401 döner)
        jwt.verify(refreshToken, env.jwtRefreshSecret, { algorithms: ['HS256'] });

        const user = await prisma.user.findFirst({ where: { refreshToken: hashToken(refreshToken) } });
        if (!user) throw Errors.tokenExpired();
        if (!user.isActive) throw Errors.accountDisabled();

        const tokens = issueTokens(user);
        await prisma.user.update({
            where: { id: user.id },
            data: { refreshToken: hashToken(tokens.refreshToken) },
        });

        return tokens;
    },

    // ÇIKIŞ YAPMA MANTIĞI
    async logoutUser(refreshToken: string) {
        await prisma.user.updateMany({
            where: { refreshToken: hashToken(refreshToken) },
            data: { refreshToken: null },
        });
    }
}
