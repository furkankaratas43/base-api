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
} as const;

export default config;