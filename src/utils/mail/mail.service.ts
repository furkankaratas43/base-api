import nodemailer from 'nodemailer';
import {logger} from "@/utils/logger/winston";
import env from "@/config/env";


// E-posta taşıyıcısını (Transporter) oluşturuyoruz
const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: parseInt(env.smtpPort as string, 10),
    auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
    },
});

export const mailService = {

    // Çekirdek Gönderme Fonksiyonu
    async sendMail(to: string, subject: string, htmlContent: string) {
        try {
            const info = await transporter.sendMail({
                from: `"Base API Mail Servisi" <${env.smtpFrom}>`,
                to,
                subject,
                html: htmlContent,
            });

            logger.info(`E-posta gönderildi: ${info.messageId}`);
            return true;
        } catch (error) {
            // E-posta gönderimi başarısız olursa uygulamayı çökertmemek için hatayı logluyoruz
            logger.error(`E-posta gönderme hatası: ${error}`);
            return false;
        }
    },

    // 1. Senaryo: E-posta Doğrulama Linki
    async sendVerificationEmail(to: string, token: string) {
        const verifyLink = `${env.frontendUrl}/verify-email?token=${token}`;

        const html = `
            <h2>Hoş Geldin!</h2>
            <p>Hesabını başarıyla oluşturdun. Lütfen e-posta adresini doğrulamak için aşağıdaki butona tıkla:</p>
            <a href="${verifyLink}" style="padding: 10px 20px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px;">E-postamı Doğrula</a>
            <p>Eğer butona tıklayamıyorsan şu linki tarayıcına yapıştırabilirsin:</p>
            <p>${verifyLink}</p>
            <p>Bu link 24 saat boyunca geçerlidir.</p>
        `;

        // Beklemeden (await yapmadan) gönderebiliriz, böylece kullanıcıya anında yanıt döner
        await this.sendMail(to, "E-posta Adresinizi Doğrulayın", html);
    },

    // 2. Senaryo: Şifre Sıfırlama Linki
    async sendPasswordResetEmail(to: string, token: string) {
        const resetLink = `${env.frontendUrl}/reset-password?token=${token}`;

        const html = `
            <h2>Şifre Sıfırlama Talebi</h2>
            <p>Şifrenizi sıfırlamak için bir talep aldık. İşleme devam etmek için aşağıdaki butona tıklayın:</p>
            <a href="${resetLink}" style="padding: 10px 20px; background-color: #2196F3; color: white; text-decoration: none; border-radius: 5px;">Şifremi Sıfırla</a>
            <p>Bu işlemi siz yapmadıysanız bu e-postayı görmezden gelebilirsiniz.</p>
            <p>Bu link 1 saat boyunca geçerlidir.</p>
        `;

        await this.sendMail(to, "Şifre Sıfırlama Talebiniz", html);
    }
};