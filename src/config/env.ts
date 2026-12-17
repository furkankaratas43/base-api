import dotenv from 'dotenv';
dotenv.config();

const config = {
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    apiVersion: process.env.API_VERSION || 'v1',
    apiPrefix: process.env.API_PREFIX || '/api',
    databaseUrl: process.env.DATABASE_URL || '',
    isDev: process.env.NODE_ENV === 'development',
    isProd: process.env.NODE_ENV === 'production',
    isTest: process.env.NODE_ENV !== 'development' && process.env.NODE_ENV !== 'production',
    logLevel: process.env.LOG_LEVEL || 'info',
    jwtAccessSecret: process.env.JWT_ACCESS_SECRET || '',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || '',
    jwtAccessExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m',
    jwtRefreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: process.env.SMTP_PORT || '',
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
    smtpFrom: process.env.EMAIL_FROM || '',
    frontendUrl: process.env.FRONTEND_URL || '',
    redisHost: process.env.REDIS_HOST || '',
    redisPort: process.env.REDIS_PORT || '',
    redisPass: process.env.REDIS_PASS || '',
    corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000').split(',').map((o) => o.trim()).filter(Boolean),
    emailRetryAttempts: parseInt(process.env.EMAIL_RETRY_ATTEMPTS || '5', 10),
    emailRetryDelayMs: parseInt(process.env.EMAIL_RETRY_DELAY_MS || '5000', 10),
    emailEnqueueTimeoutMs: parseInt(process.env.EMAIL_ENQUEUE_TIMEOUT_MS || '2000', 10),
    requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION === 'true',
    swaggerEnabled: process.env.ENABLE_SWAGGER ? process.env.ENABLE_SWAGGER === 'true' : process.env.NODE_ENV !== 'production',
    publicUrl: process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || '3000'}`,
    r2AccountId: process.env.R2_ACCOUNT_ID || '',
    r2AccessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
    r2BucketName: process.env.R2_BUCKET_NAME || '',
    r2PublicUrl: process.env.R2_PUBLIC_URL || '',
} as const;

// Canlıda boş secret ile sessizce açılmak yerine hemen hata ver
if (config.isProd) {
    const required = {
        DATABASE_URL: config.databaseUrl,
        JWT_ACCESS_SECRET: config.jwtAccessSecret,
        JWT_REFRESH_SECRET: config.jwtRefreshSecret,
        REDIS_HOST: config.redisHost,
        REDIS_PORT: config.redisPort,
    };
    const missing = Object.entries(required).filter(([, v]) => !v).map(([k]) => k);
    if (missing.length > 0) {
        throw new Error(`Eksik ortam değişkenleri: ${missing.join(', ')}`);
    }
    if (config.jwtAccessSecret.length < 32 || config.jwtRefreshSecret.length < 32) {
        throw new Error('JWT secret değerleri en az 32 karakter olmalıdır.');
    }
    if (config.jwtAccessSecret === config.jwtRefreshSecret) {
        throw new Error('JWT_ACCESS_SECRET ve JWT_REFRESH_SECRET farklı olmalıdır.');
    }
}

export default config;