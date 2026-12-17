import express, { Application } from 'express';
import config from '@/config/env';
import {requestId} from "@/middlewares/requestId.middleware";
import morganMiddleware from "@/middlewares/morgan.middleware";
import helmetMiddleware from "@/middlewares/helmet.middleware";
import corsMiddleware from "@/middlewares/cors.middleware";
import cookieMiddleware from "@/middlewares/cookie.middleware";
import { generalLimiter } from "@/middlewares/rateLimit.middleware";
import {notFound} from "@/middlewares/notFound.middleware";
import {errorHandler} from "@/middlewares/error.middleware";
import routes from '@/routes';
import healthRoutes from '@/modules/main/health.routes';
import swaggerUi from "swagger-ui-express";
import { getOpenApiDocumentation } from '@/config/swagger';

const app: Application = express();

// Security and logging middlewares
app.set('trust proxy', 1);
app.use(requestId)
// Sağlık kontrolleri rate limit ve HTTP logunun dışında kalır: orkestratör sık aralıkla çağırır
app.use(`${config.apiPrefix}/health`, healthRoutes)
app.use(morganMiddleware)
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(cookieMiddleware);
app.use(generalLimiter);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger UI
// Production'da varsayılan olarak kapalıdır (ENABLE_SWAGGER=true ile açılır)
if (config.swaggerEnabled) {
    const openApiDocument = getOpenApiDocumentation();
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));
}

// Routes
app.use(config.apiPrefix, routes);

// 404 — not found route
app.use(notFound);

// Global error handler
app.use(errorHandler);

export default app;