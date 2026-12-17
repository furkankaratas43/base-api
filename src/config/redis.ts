import Redis from 'ioredis';
import env from "@/config/env";
import {logger} from "@/utils/logger/winston";

export const redisClient = new Redis({
    host: env.redisHost,
    port: parseInt(env.redisPort,10),
    password: env.redisPass || undefined,
    maxRetriesPerRequest: null, // BullMQ için bu ayarın null olması zorunludur
});

redisClient.on('connect', () => logger.info('✅ Redis bağlantısı başarılı.'));
redisClient.on('error', (err) => logger.error(`❌ Redis Hatası: ${err.message}`));