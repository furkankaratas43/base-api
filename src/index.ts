import app from '@/app';
import config from '@/config/env';

const server = app.listen(config.port, () => {
    console.log(`🚀 Server → http://localhost:${config.port}${config.apiPrefix}`);
    console.log(`📋 Environment: ${config.env}`);
});

// Graceful shutdown — örn. Kubernetes pod'u kapatırken SIGTERM gönderir.
// server.close() yeni bağlantıları reddeder, mevcut isteklerin bitmesini bekler.
const shutdown = (signal: string) => {
    console.log(`\n${signal} alındı — sunucu kapatılıyor...`);
    server.close(() => {
        console.log('✅ Tüm bağlantılar kapandı, süreç sonlandı.');
        process.exit(0);
    });
};



process.on('SIGTERM', () => shutdown('SIGTERM')); // container orchestration
process.on('SIGINT',  () => shutdown('SIGINT'));  // Ctrl+C

// Yakalanmamış promise redleri — crash'i logla ve çık
process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Rejection:', reason);
    process.exit(1);
});