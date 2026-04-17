import { Queue, Worker, Job } from 'bullmq';
import { redisClient } from '@/config/redis';
import {logger} from "@/utils/logger/winston";
import {mailService} from "@/utils/mail/mail.service";

// 1. KUYRUK (Görevleri sıraya sokan yer)
export const emailQueue = new Queue('EmailQueue', { connection: redisClient });

// 2. İŞÇİ (Kuyruktaki görevleri alıp yapan yer)
export const emailWorker = new Worker('EmailQueue', async (job: Job) => {
    const { type, to, token } = job.data;

    logger.info(`Arka plan görevi işleniyor: ${job.name} -> ${to}`);

    if (type === 'verification') {
        await mailService.sendVerificationEmail(to, token);
    } else if (type === 'reset-password') {
        await mailService.sendPasswordResetEmail(to, token);
    }
}, { connection: redisClient });

// Olay Dinleyicileri (Loglama için)
emailWorker.on('completed', (job) => logger.info(`✅ Görev tamamlandı: ${job.id}`));
emailWorker.on('failed', (job, err) => logger.error(`❌ Görev başarısız: ${job?.id}, Hata: ${err.message}`));