import morgan, { StreamOptions } from 'morgan'
import { Request } from 'express'
import { logger } from '@/utils/logger/winston'
import env from "@/config/env";

// Morgan çıktısını Winston'a yönlendiren stream
const stream: StreamOptions = {
    write: (message) => logger.http(message.trim()),
}

// req.id'yi Morgan formatına ekle
morgan.token('reqId', (req: Request) => req.id ?? '-')
morgan.token('body', (req: Request) => {
    if (!req.body || Object.keys(req.body).length === 0) return '-'
    // Şifreyi loglamıyoruz
    const safe = { ...req.body }
    if (safe.password) safe.password = '***'
    if (safe.token) safe.token = '***'
    return JSON.stringify(safe)
})

const format = env.isProd
    ? ':reqId :remote-addr :method :url :status :res[content-length] :response-time ms'
    : ':reqId :method :url :status :response-time ms - :body'

const morganMiddleware = morgan(format, { stream })

export default morganMiddleware;