import cors from "cors";
import env from "@/config/env";

// İzinli origin'ler CORS_ORIGINS env değişkeninden (virgülle ayrılmış) okunur
const corsOptions: cors.CorsOptions = {
    origin: function (origin, callback) {
        // origin yoksa (Postman, sunucudan sunucuya istek) izin verilir
        if (!origin || env.corsOrigins.includes(origin)) {
            callback(null, true);
        } else {
            // Hata fırlatmak yerine origin reddedilir; tarayıcı CORS başlığı göremez ve isteği engeller
            callback(null, false);
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
}

export default cors(corsOptions);
