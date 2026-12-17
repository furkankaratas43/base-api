import { Request, Response, NextFunction } from 'express';
import {redisClient} from "@/config/redis";
import {logger} from "@/utils/logger/winston";
import {withTimeout} from "@/utils/withTimeout";

// Redis yanıt vermezse istek önbelleksiz devam eder, beklemez
const CACHE_TIMEOUT_MS = 500;

export const cache = (durationInSeconds: number) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        // Sadece GET isteklerini önbelleğe alıyoruz
        if (req.method !== 'GET') {
            return next();
        }

        // Önbellek anahtarını URL'den üretiyoruz (Örn: "/api/posts?page=1")
        const key = `cache:${req.originalUrl}`;

        try {
            // 1. Redis'te bu veri var mı bak
            const cachedData = await withTimeout(redisClient.get(key), CACHE_TIMEOUT_MS, 'Redis okuma');

            if (cachedData) {
                // Veri varsa, veritabanına (Controller'a) HİÇ GİTMEDEN anında yanıt dön!
                res.setHeader('X-Cache', 'HIT'); // Frontend'in önbellekten geldiğini anlaması için
                res.status(200).json(JSON.parse(cachedData));
                return;
            }

            // 2. Veri Yoksa (Cache Miss), Controller'a gitmesine izin ver
            res.setHeader('X-Cache', 'MISS');

            // Express'in standart res.json() metodunu geçici olarak ele geçiriyoruz (Intercept)
            const originalJson = res.json.bind(res);

            // Controller veriyi gönderirken araya girip Redis'e kaydediyoruz
            res.json = (body: any) => {
                // Veriyi Redis'e kaydet ve süresini ayarla (EX = saniye cinsinden)
                redisClient.set(key, JSON.stringify(body), 'EX', durationInSeconds)
                    .catch((err) => logger.error(`Redis Cache yazma hatası: ${err}`));

                // Kullanıcıya orijinal veriyi gönder
                return originalJson(body);
            };

            next();
        } catch (error) {
            logger.error(`Redis Cache Hatası: ${error}`);
            res.setHeader('X-Cache', 'BYPASS');
            next(); // Redis çökse bile uygulama çalışmaya devam etsin
        }
    };
};