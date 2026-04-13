import cors from "cors";

const allowedOrigins = [
    'http://localhost:3000' // Sadece geliştirme (development) ortamı için
];
const corsOptions = {
    origin: function (origin:any, callback:any) {
        if (!origin || allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('CORS politikası gereği bu origin engellendi.'));
            return;
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
}

export default cors(corsOptions);