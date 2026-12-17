import express, { Request, Response, NextFunction } from 'express';
import { responder } from '@/utils/response/responder';
import { healthService } from '@/modules/main/health.service';

const router = express.Router();

// GET /api/health/live: süreç ayakta mı? (bağımlılıklara bakmaz; Kubernetes livenessProbe, Docker HEALTHCHECK)
router.get('/live', (req: Request, res: Response) => {
    responder.send(res, { data: { status: 'ok' } }, req);
});

// GET /api/health: veritabanı ve Redis dahil trafik almaya hazır mı? (readinessProbe, izleme servisleri)
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { healthy, body } = await healthService.check();
        responder.send(res, { data: body, statusCode: healthy ? 200 : 503 }, req);
    } catch (error) {
        next(error);
    }
});

export default router;
