import {prisma} from "@/utils/prisma";
import argon2 from "argon2";
import env from "@/config/env";
import jwt, {SignOptions} from "jsonwebtoken";
import {Errors} from "@/utils/response/errors";
import crypto from 'crypto';
import {emailQueue} from "@/utils/queues/emailQueue";
import formatDate from "@/utils/date";
import {logger} from "@/utils/logger/winston";
import {withTimeout} from "@/utils/withTimeout";

const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 saat
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;          // 1 saat

// E-postayla gönderilen token'ın düz hâli kullanıcıya gider, veritabanına yalnızca özeti yazılır
function generateEmailToken(ttlMs: number) {
    const token = crypto.randomBytes(32).toString('hex');
    return { token, hash: hashToken(token), expires: new Date(Date.now() + ttlMs) };
}

// E-posta görevini kuyruğa ekler. Redis yanıt vermiyorsa istek asılı kalmasın ve kayıt/şifre sıfırlama
// isteği 500 ile bitmesin diye hata loglanır; kullanıcı doğrulama e-postasını yeniden isteyebilir.
async function enqueueEmail(name: string, data: { type: string; to: string; token: string }) {
    try {
        await withTimeout(emailQueue.add(name, data), env.emailEnqueueTimeoutMs, 'E-posta kuyruğuna ekleme');
    } catch (error) {
        logger.error(`E-posta kuyruğa eklenemedi (${name} -> ${data.to}): ${error instanceof Error ? error.message : error}`);
    }
}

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
        const verification = generateEmailToken(EMAIL_VERIFICATION_TTL_MS);
        const newUser = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                role: 'USER',
                emailVerificationToken: verification.hash,
                emailVerificationExpires: verification.expires
            }
        });

        await enqueueEmail('SendVerificationMail', {
            type: 'verification',
            to: newUser.email,
            token: verification.token
        });
        const { password: _, refreshToken: __, emailVerificationToken: ___, emailVerificationExpires: _e, passwordResetToken: ____, createdAt: _____, updatedAt: ______, ...userWithoutPassword } = newUser;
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
        if (env.requireEmailVerification && !loginUser.isEmailVerified) {
            throw Errors.emailNotVerified();
        }

        const { accessToken, refreshToken } = issueTokens(loginUser);

        // Refresh token'ın düz hali değil, SHA-256 özeti saklanır (DB sızarsa token kullanılamaz)
        await prisma.user.update({
            where: { id: loginUser.id },
            data: { refreshToken: hashToken(refreshToken), lastLoginAt: formatDate({format: "YYYY-MM-DDTHH:mm:ss.SSSZ", timezone: "Europe/Istanbul"}) },
        });
        const { password: _, refreshToken: __, emailVerificationToken: ___, emailVerificationExpires: _e, passwordResetToken: ____, createdAt: _____, updatedAt: ______, ...user } = loginUser;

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

    // E-POSTA DOĞRULAMA
    // updateMany tek sorguda hem kontrol hem güncelleme yapar; aynı token iki kez kullanılamaz
    async verifyEmail(token: string) {
        const result = await prisma.user.updateMany({
            where: {
                emailVerificationToken: hashToken(token),
                emailVerificationExpires: { gt: new Date() },
            },
            data: {
                isEmailVerified: true,
                emailVerificationToken: null,
                emailVerificationExpires: null,
            },
        });
        if (result.count === 0) throw Errors.invalidToken();
    },

    // Doğrulama e-postasını yeniden gönder. Hesabın var olup olmadığı dışarıya sızdırılmaz:
    // controller her durumda aynı yanıtı döner.
    async resendVerification(email: string) {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || user.isEmailVerified || !user.isActive) return;

        const verification = generateEmailToken(EMAIL_VERIFICATION_TTL_MS);
        await prisma.user.update({
            where: { id: user.id },
            data: { emailVerificationToken: verification.hash, emailVerificationExpires: verification.expires },
        });
        await enqueueEmail('SendVerificationMail', {
            type: 'verification',
            to: user.email,
            token: verification.token
        });
    },

    // ŞİFRE SIFIRLAMA: 1. adım. Hesap yoksa sessizce çıkılır (kullanıcı numaralandırmayı önler).
    async forgotPassword(email: string) {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.isActive) return;

        const reset = generateEmailToken(PASSWORD_RESET_TTL_MS);
        await prisma.user.update({
            where: { id: user.id },
            data: { passwordResetToken: reset.hash, passwordResetExpires: reset.expires },
        });
        await enqueueEmail('SendPasswordResetMail', {
            type: 'reset-password',
            to: user.email,
            token: reset.token
        });
    },

    // ŞİFRE SIFIRLAMA: 2. adım. Başarılı olursa tüm açık oturumlar kapanır.
    async resetPassword(token: string, newPassword: string) {
        const hashedPassword = await argon2.hash(newPassword);
        const result = await prisma.user.updateMany({
            where: {
                passwordResetToken: hashToken(token),
                passwordResetExpires: { gt: new Date() },
                isActive: true,
            },
            data: {
                password: hashedPassword,
                passwordResetToken: null,
                passwordResetExpires: null,
                refreshToken: null,
            },
        });
        if (result.count === 0) throw Errors.invalidToken();
    },

    // ÇIKIŞ YAPMA MANTIĞI
    async logoutUser(refreshToken: string) {
        await prisma.user.updateMany({
            where: { refreshToken: hashToken(refreshToken) },
            data: { refreshToken: null },
        });
    }
}
