import winston from 'winston'
import env from "@/config/env";
import DailyRotateFile from 'winston-daily-rotate-file';

const { combine, timestamp, json, colorize, printf, errors } = winston.format

// 1. HATA LOGLARI İÇİN DÖNDÜRÜCÜ (Error Logs)
const errorRotateTransport = new DailyRotateFile({
    filename: 'logs/error-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    level: 'error',
    zippedArchive: true,
    maxSize: '20m',
    maxFiles: '30d'
});

// 2. GENEL LOGLAR İÇİN DÖNDÜRÜCÜ (Combined Logs)
const combinedRotateTransport = new DailyRotateFile({
    filename: 'logs/combined-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '20m',
    maxFiles: '14d'
});

export const logger = winston.createLogger({
    level: env.logLevel ?? 'info',
    format: combine(
        errors({ stack: true }),  // Error nesnelerinde stack trace yakalar
        timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
        json()
    ),
    transports: [
        combinedRotateTransport,
        errorRotateTransport
    ],
})

if (!env.isProd) {
    const consoleLogFormat = combine(
        colorize(),
        printf(({ level, message, timestamp, stack, ...meta }) => {
            const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''
            return `${timestamp} [${level}] ${stack ?? message} ${metaStr}`;
        })
    );
    logger.add(new winston.transports.Console({
        format: consoleLogFormat
    }));
}