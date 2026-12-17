import { Queue, Worker, Job, UnrecoverableError } from 'bullmq';
import { redisClient } from '@/config/redis';
import env from '@/config/env';
import {logger} from "@/utils/logger/winston";
import {mailService} from "@/utils/mail/mail.service";

// 1. KUYRUK (Görevleri sıraya sokan yer)
// Başarısız görev üstel bekleme ile yeniden denenir: delay, 2*delay, 4*delay ...
// (varsayılan: 5 deneme, 5sn / 10sn / 20sn / 40sn arayla)
export const emailQueue = new Queue('EmailQueue', {
    connection: redisClient,
    defaultJobOptions: {
        attempts: env.emailRetryAttempts,
        backoff: { type: 'exponential', delay: env.emailRetryDelayMs },
        removeOnComplete: { age: 60 * 60, count: 1000 },        // 1 saat veya son 1000 görev
        removeOnFail: { age: 7 * 24 * 60 * 60, count: 5000 },   // hatalı görevler 7 gün incelenebilir
    },
});

// 2. İŞÇİ (Kuyruktaki görevleri alıp yapan yer)
// İşlev hata fırlatırsa BullMQ görevi yukarıdaki ayarlara göre yeniden dener.
export const emailWorker = new Worker('EmailQueue', async (job: Job) => {
    const { type, to, token } = job.data;

    logger.info(`Arka plan görevi işleniyor: ${job.name} -> ${to} (deneme ${job.attemptsMade + 1}/${job.opts.attempts ?? 1})`);

    if (type === 'verification') {
        await mailService.sendVerificationEmail(to, token);
    } else if (type === 'reset-password') {
        await mailService.sendPasswordResetEmail(to, token);
    } else {
        // Bilinmeyen görev tipi yeniden denemeyle düzelmez
        throw new UnrecoverableError(`Bilinmeyen e-posta görev tipi: ${type}`);
    }
}, { connection: redisClient });

// Olay Dinleyicileri (Loglama için)
emailWorker.on('completed', (job) => logger.info(`Görev tamamlandı: ${job.id}`));
emailWorker.on('failed', (job, err) => {
    if (!job) {
        logger.error(`Görev başarısız (görev bilgisi yok): ${err.message}`);
        return;
    }
    const attempts = job.opts.attempts ?? 1;
    const willRetry = job.attemptsMade < attempts && !(err instanceof UnrecoverableError);
    if (willRetry) {
        logger.warn(`Görev başarısız, yeniden denenecek: ${job.id} (${job.attemptsMade}/${attempts}), Hata: ${err.message}`);
    } else {
        logger.error(`Görev kalıcı olarak başarısız: ${job.id} (${job.attemptsMade}/${attempts}), Hata: ${err.message}`);
    }
});
