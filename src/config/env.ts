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
    r2AccountId: process.env.R2_ACCOUNT_ID || '',
    r2AccessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
    r2BucketName: process.env.R2_BUCKET_NAME || '',
    r2PublicUrl: process.env.R2_PUBLIC_URL || '',
} as const;

export default config;