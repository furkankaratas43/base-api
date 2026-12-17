import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';

const sendMail = vi.hoisted(() => vi.fn());
vi.mock('nodemailer', () => ({
    default: { createTransport: () => ({ sendMail }) },
}));

import env from '@/config/env';

type EmailQueueModule = typeof import('@/utils/queues/emailQueue');
let emailQueue: EmailQueueModule['emailQueue'];
let emailWorker: EmailQueueModule['emailWorker'];

// Test kurulumu env modülünü zaten yüklediği için ayarlar nesne üzerinde değiştirilir.
// Kuyruk ayarları oluşturulurken okuduğundan modül bu değişiklikten sonra dinamik olarak yüklenir.
beforeAll(async () => {
    const mutableEnv = env as unknown as { emailRetryAttempts: number; emailRetryDelayMs: number };
    mutableEnv.emailRetryAttempts = 3;
    mutableEnv.emailRetryDelayMs = 50;
    ({ emailQueue, emailWorker } = await import('@/utils/queues/emailQueue'));
});

const verificationJob = { type: 'verification', to: 'kisi@ornek.com', token: 'a'.repeat(64) };

beforeEach(async () => {
    sendMail.mockReset();
    await emailQueue.obliterate({ force: true });
});

afterAll(async () => {
    await emailWorker.close();
    await emailQueue.close();
});

describe('E-posta kuyruğu yeniden deneme', () => {
    it('geçici SMTP hatasında görevi yeniden dener ve sonunda gönderir', async () => {
        sendMail
            .mockRejectedValueOnce(new Error('SMTP bağlantısı koptu'))
            .mockRejectedValueOnce(new Error('SMTP zaman aşımı'))
            .mockResolvedValue({ messageId: 'mesaj-1' });

        const job = await emailQueue.add('SendVerificationMail', verificationJob);

        await vi.waitFor(async () => expect(await job.isCompleted()).toBe(true), { timeout: 8000, interval: 50 });
        expect(sendMail).toHaveBeenCalledTimes(3);
        expect(sendMail.mock.calls[2][0]).toMatchObject({ to: 'kisi@ornek.com' });
    });

    it('SMTP kalıcı olarak çökükse deneme sayısı dolunca görevi başarısız bırakır', async () => {
        sendMail.mockRejectedValue(new Error('SMTP kapalı'));

        const job = await emailQueue.add('SendVerificationMail', verificationJob);

        await vi.waitFor(async () => expect(await job.isFailed()).toBe(true), { timeout: 8000, interval: 50 });
        const failed = await emailQueue.getJob(job.id!);
        expect(sendMail).toHaveBeenCalledTimes(3);
        expect(failed?.attemptsMade).toBe(3);
        expect(failed?.failedReason).toContain('SMTP kapalı');
    });

    it('bilinmeyen görev tipini yeniden denemez', async () => {
        const job = await emailQueue.add('Bilinmeyen', { type: 'bilinmeyen', to: 'kisi@ornek.com', token: 'x' });

        await vi.waitFor(async () => expect(await job.isFailed()).toBe(true), { timeout: 8000, interval: 50 });
        const failed = await emailQueue.getJob(job.id!);
        expect(failed?.attemptsMade).toBe(1);
        expect(sendMail).not.toHaveBeenCalled();
    });
});
